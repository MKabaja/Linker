'use server';

import { revalidatePath } from 'next/cache';
import {
	requireRole,
	requireUser,
} from '@/features/auth/server/services/current-user.service';
import {
	type ScanLogInput,
	scanLogInputSchema,
} from '@/features/returns/model/logs/scan-log.schemas';
import type { SaveScanLogResult } from '@/features/returns/model/logs/scan-log.types';
import type { CandidateProductsResult } from '@/features/returns/model/returns/candidate-products.types';
import {
	type CreateReturnInput,
	createReturnSchema,
	type OrderIdInput,
	orderIdSchema,
	type ReturnCorrectionInput,
	type ReturnIdInput,
	type ReturnRefundInput,
	returnCorrectionSchema,
	returnIdSchema,
	returnRefundSchema,
	type UpdateReturnInput,
	updateReturnSchema,
} from '@/features/returns/model/returns/returns.schemas';
import type {
	CreateReturnResult,
	DeleteReturnResult,
	RestoreReturnResult,
	SetReturnCorrectionResult,
	SetReturnRefundResult,
	UpdateReturnResult,
} from '@/features/returns/model/returns/returns.types';
import {
	type TypedNumberRequest,
	typedNumberRequestSchema,
} from '@/features/returns/model/scanning/typed-number.schemas';
import type {
	PendingReturnView,
	TypedNumberSearchResult,
} from '@/features/returns/model/scanning/typed-number.types';
import { getCandidateProducts } from '@/features/returns/server/services/orders/candidate-products.service';
import { searchTypedNumber } from '@/features/returns/server/services/orders/typed-number-search.service';
import { getPendingReturns } from '@/features/returns/server/services/returns/pending-returns.service';
import {
	changeReturnCorrection,
	changeReturnRefund,
	createReturn,
	deleteReturn,
	getReturnRecord,
	restoreReturn,
	updateReturn,
} from '@/features/returns/server/services/returns/returns.service';
import { saveScanLog } from '@/features/returns/server/services/scan-log.service';
import {
	isEventLogEnabled,
	logReturnsEvent,
} from '@/features/returns/server/sources/logs/event-log.source';
import { toReturnItemQuantities } from '@/features/returns/utils/logs/event-log-items';

type InvalidInput = { status: 'invalid' };

type LoggedUser = { id: number; name: string };

function toUserLogContext(user: LoggedUser) {
	return { userId: user.id, userName: user.name };
}

async function createReturnAction(
	input: CreateReturnInput,
): Promise<CreateReturnResult | InvalidInput> {
	const user = await requireUser();
	const parsedInput = createReturnSchema.safeParse(input);

	if (!parsedInput.success) {
		return { status: 'invalid' };
	}

	const result = await createReturn({
		orderId: parsedInput.data.orderId,
		userId: user.id,
		matchedBy: parsedInput.data.matchedBy,
		scannedLabel: parsedInput.data.scannedLabel ?? null,
		now: new Date(),
	});

	if (result.status === 'created' || result.status === 'duplicate') {
		logReturnsEvent({
			...toUserLogContext(user),
			type: result.status === 'created' ? 'return.created' : 'return.duplicate',
			orderId: parsedInput.data.orderId,
			returnId: result.returnRecord.id,
			matchedBy: parsedInput.data.matchedBy,
			scannedLabel: parsedInput.data.scannedLabel ?? null,
		});
	}

	if (result.status === 'created') {
		revalidatePath('/returns');
	}

	return result;
}

async function updateReturnAction(
	input: UpdateReturnInput,
): Promise<UpdateReturnResult | InvalidInput> {
	const user = await requireUser();
	const parsedInput = updateReturnSchema.safeParse(input);

	if (!parsedInput.success) {
		return { status: 'invalid' };
	}

	const recordBefore = isEventLogEnabled()
		? await getReturnRecord(parsedInput.data.returnId)
		: null;
	const result = await updateReturn({
		update: parsedInput.data,
		userId: user.id,
		now: new Date(),
	});

	if (result.status === 'updated') {
		logReturnsEvent({
			...toUserLogContext(user),
			type: 'return.updated',
			returnId: parsedInput.data.returnId,
			noteChanged:
				parsedInput.data.note !== undefined &&
				parsedInput.data.note !== recordBefore?.note,
			itemsBefore: toReturnItemQuantities(recordBefore?.items ?? []),
			itemsAfter: toReturnItemQuantities(result.returnRecord.items),
		});
		revalidatePath('/returns');
		revalidatePath(`/returns/${parsedInput.data.returnId}`);
	}

	return result;
}

async function deleteReturnAction(
	input: ReturnIdInput,
): Promise<DeleteReturnResult | InvalidInput> {
	const user = await requireUser();
	const parsedInput = returnIdSchema.safeParse(input);

	if (!parsedInput.success) {
		return { status: 'invalid' };
	}

	const { returnId } = parsedInput.data;
	const result = await deleteReturn({
		returnId,
		userId: user.id,
		now: new Date(),
	});

	if (result.status === 'deleted') {
		logReturnsEvent({
			...toUserLogContext(user),
			type: 'return.deleted',
			returnId,
		});
		revalidatePath('/returns');
		revalidatePath(`/returns/${returnId}`);
	}

	return result;
}

async function restoreReturnAction(
	input: ReturnIdInput,
): Promise<RestoreReturnResult | InvalidInput> {
	const user = await requireUser();
	const parsedInput = returnIdSchema.safeParse(input);

	if (!parsedInput.success) {
		return { status: 'invalid' };
	}

	const { returnId } = parsedInput.data;
	const result = await restoreReturn({
		returnId,
		userId: user.id,
		now: new Date(),
	});

	if (result.status === 'restored') {
		logReturnsEvent({
			...toUserLogContext(user),
			type: 'return.restored',
			returnId,
		});
		revalidatePath('/returns');
		revalidatePath(`/returns/${returnId}`);
	}

	return result;
}

async function setReturnCorrectionAction(
	input: ReturnCorrectionInput,
): Promise<SetReturnCorrectionResult | InvalidInput> {
	const user = await requireUser();
	const parsedInput = returnCorrectionSchema.safeParse(input);

	if (!parsedInput.success) {
		return { status: 'invalid' };
	}

	const { returnId, isIssued } = parsedInput.data;
	const result = await changeReturnCorrection({
		returnId,
		isIssued,
		userId: user.id,
		now: new Date(),
	});

	if (result.status === 'updated') {
		logReturnsEvent({
			...toUserLogContext(user),
			type: 'return.correction',
			returnId,
			isIssued,
		});
		revalidatePath('/returns');
		revalidatePath(`/returns/${returnId}`);
	}

	return result;
}

/**
 * Zaznacza albo odznacza zwrot płatności.
 *
 * @remarks Tylko administrator: dla innej roli kończy się `notFound()` (wyjątek, bez zmian w bazie).
 */
async function setReturnRefundAction(
	input: ReturnRefundInput,
): Promise<SetReturnRefundResult | InvalidInput> {
	const user = await requireRole('admin');
	const parsedInput = returnRefundSchema.safeParse(input);

	if (!parsedInput.success) {
		return { status: 'invalid' };
	}

	const { returnId, isIssued } = parsedInput.data;
	const result = await changeReturnRefund({
		returnId,
		isIssued,
		userId: user.id,
		now: new Date(),
	});

	if (result.status === 'updated') {
		logReturnsEvent({
			...toUserLogContext(user),
			type: 'return.refund',
			returnId,
			isIssued,
		});
		revalidatePath('/returns');
		revalidatePath(`/returns/${returnId}`);
	}

	return result;
}

async function saveScanLogAction(
	input: ScanLogInput,
): Promise<SaveScanLogResult> {
	const user = await requireUser();
	const parsedInput = scanLogInputSchema.safeParse(input);

	if (!parsedInput.success) {
		return { status: 'invalid' };
	}

	await saveScanLog({ scanLog: parsedInput.data, user });
	return { status: 'saved' };
}

async function searchTypedNumberAction(
	input: TypedNumberRequest,
): Promise<TypedNumberSearchResult> {
	await requireUser();
	const parsedInput = typedNumberRequestSchema.safeParse(input);

	if (!parsedInput.success) {
		return { status: 'invalid' };
	}

	return {
		status: 'ok',
		candidates: await searchTypedNumber({
			...parsedInput.data,
			now: new Date(),
		}),
	};
}

async function getCandidateProductsAction(
	input: OrderIdInput,
): Promise<CandidateProductsResult> {
	await requireUser();
	const parsedInput = orderIdSchema.safeParse(input);

	if (!parsedInput.success) {
		return { status: 'invalid' };
	}

	return {
		status: 'ok',
		products: await getCandidateProducts(parsedInput.data.orderId),
	};
}

async function listPendingReturnsAction(): Promise<PendingReturnView[]> {
	await requireUser();
	return getPendingReturns(new Date());
}

export {
	createReturnAction,
	deleteReturnAction,
	getCandidateProductsAction,
	listPendingReturnsAction,
	restoreReturnAction,
	saveScanLogAction,
	searchTypedNumberAction,
	setReturnCorrectionAction,
	setReturnRefundAction,
	updateReturnAction,
};
