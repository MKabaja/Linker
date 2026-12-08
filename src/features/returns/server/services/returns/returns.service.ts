import 'server-only';
import type { UserRole } from '@/features/auth/model/auth.schemas';
import type { NewReturnItem } from '@/features/returns/model/returns/new-return.types';
import type { ScannerMatchedBy } from '@/features/returns/model/returns/return-origin.constants';
import type { UpdateReturn } from '@/features/returns/model/returns/returns.schemas';
import type {
	CreateReturnResult,
	CsvFile,
	DayReturns,
	DeleteReturnResult,
	OrderDetails,
	RefundByReturnId,
	RestoreReturnResult,
	ReturnCorrection,
	ReturnDetails,
	ReturnNeighbors,
	ReturnRecord,
	SetReturnCorrectionResult,
	SetReturnRefundResult,
	UpdateReturnResult,
} from '@/features/returns/model/returns/returns.types';
import {
	defaultReturnsListFilters,
	RETURNS_PAGE_SIZE,
} from '@/features/returns/model/returns/returns-list.constants';
import type {
	ReturnsCorrectionFilter,
	ReturnsListScope,
} from '@/features/returns/model/returns/returns-list.types';
import { toDuplicateReturnWarning } from '@/features/returns/server/mappers/returns/duplicate-return.mapper';
import {
	findRefundsByReturnIds,
	findReturnById,
	findReturnByOrderId,
	findReturnEvents,
	findReturnNeighbors,
	findReturnsInScope,
	findReturnsPage,
	findReturnsWithoutSnapshot,
	insertReturnIfAbsent,
	restoreReturnWithEvent,
	setReturnCorrection,
	setReturnRefund,
	softDeleteReturnWithEvent,
	updateReturnSnapshot,
	updateReturnWithEvent,
} from '@/features/returns/server/repositories/returns.repository';
import { buildReturnsCsv } from '@/features/returns/utils/returns/returns-csv';
import { toReturnsListCriteria } from '@/features/returns/utils/returns/returns-list-criteria';
import type { Page } from '@/shared/lib/paginate';
import { toWarsawDateKey } from '@/shared/lib/warsaw-time';
import { getOrderDetails } from '../orders/order-details.service';

type NewReturnRequest = {
	orderId: number;
	userId: number;
	matchedBy: ScannerMatchedBy;
	scannedLabel: string | null;
	now: Date;
};

type ReturnUpdateRequest = { update: UpdateReturn; userId: number; now: Date };

type ReturnStateChangeRequest = { returnId: number; userId: number; now: Date };

type ReturnCorrectionRequest = ReturnStateChangeRequest & { isIssued: boolean };

type RefundsRequest = { returnIds: number[]; viewerRole: UserRole };

type ReturnsPageRequest = { scope: ReturnsListScope; page: number; now: Date };

type NeighborsRequest = { scope: ReturnsListScope; now: Date };

type SnapshotBackfillSummary = {
	checkedReturns: number;
	filledReturns: number;
	missingOrderIds: number[];
};

type DayScope = ReturnsListScope & { date: string };

type CorrectionPredicateByFilter = Record<
	ReturnsCorrectionFilter,
	(correction: ReturnCorrection | null) => boolean
>;

const SNAPSHOT_BACKFILL_BATCH_SIZE = 100;

const correctionFilterPredicateByFilter: CorrectionPredicateByFilter = {
	all: () => true,
	without: (correction) => correction === null,
	with: (correction) => correction !== null,
};

/**
 * Tworzy zwrot z pozycji zamówienia, domyślnie z przyjętymi wszystkimi zamówionymi sztukami.
 *
 * @remarks
 * Gdy zwrot dla zamówienia już istnieje (także z importu albo usunięty), zwraca `duplicate` z istniejącym zwrotem
 * i danymi do ostrzeżenia, bez drugiego wpisu; równoległe wywołania rozstrzyga ograniczenie unikalne na `order_id`.
 */
async function createReturn({
	orderId,
	userId,
	matchedBy,
	scannedLabel,
	now,
}: NewReturnRequest): Promise<CreateReturnResult> {
	const existing = await findReturnByOrderId(orderId);

	if (existing) {
		return toDuplicateResult(existing);
	}

	const details = await getOrderDetails(orderId, now);

	if (details.status !== 'found') {
		return details;
	}

	const returnId = await insertReturnIfAbsent({
		orderId,
		source: details.order.source,
		customerName: details.order.customerName,
		waproOrderNumber: details.order.waproOrderNumber,
		wmsCode: details.order.wmsCode,
		note: '',
		receivedBy: userId,
		matchedBy,
		scannedLabel,
		items: toReturnItems(details.order),
		createdAt: now,
		updatedAt: now,
	});
	const returnRecord = await findReturnByOrderId(orderId);

	if (!returnRecord) {
		return { status: 'error', message: 'Nie udało się zapisać zwrotu.' };
	}

	return returnId === null
		? toDuplicateResult(returnRecord)
		: { status: 'created', returnRecord };
}

/**
 * Zmienia notatkę i przyjęte sztuki; każda zmiana dopisuje wpis do historii.
 *
 * @remarks Usuniętego zwrotu nie da się edytować: wynik `deleted`, bez zmian.
 */
async function updateReturn({
	update,
	userId,
	now,
}: ReturnUpdateRequest): Promise<UpdateReturnResult> {
	const outcome = await updateReturnWithEvent({
		update,
		userId,
		updatedAt: now,
	});

	if (outcome !== 'updated') {
		return { status: outcome };
	}

	const returnRecord = await findReturnById(update.returnId);

	return returnRecord
		? { status: 'updated', returnRecord }
		: { status: 'notFound' };
}

/**
 * Usuwa zwrot miękko: zostaje w bazie z osobą i datą usunięcia oraz wpisem `deleted` w historii.
 * Zamówienie nadal ma zwrot, więc ponowne przyjęcie kończy się `duplicate`.
 */
async function deleteReturn({
	returnId,
	userId,
	now,
}: ReturnStateChangeRequest): Promise<DeleteReturnResult> {
	const isDeleted = await softDeleteReturnWithEvent({
		returnId,
		userId,
		deletedAt: now,
	});
	return isDeleted ? { status: 'deleted' } : { status: 'notFound' };
}

/**
 * Dopisuje wpis `restored`; `notFound`, gdy zwrotu nie ma albo nie jest usunięty.
 */
async function restoreReturn({
	returnId,
	userId,
	now,
}: ReturnStateChangeRequest): Promise<RestoreReturnResult> {
	const isRestored = await restoreReturnWithEvent({
		returnId,
		userId,
		restoredAt: now,
	});
	return isRestored ? { status: 'restored' } : { status: 'notFound' };
}

/**
 * Zaznacza albo odznacza wystawienie korekty; osoba i czas zapisują się tylko przy zaznaczeniu.
 *
 * @remarks Usuniętego zwrotu nie da się zmienić: wynik `deleted`, bez zmian.
 */
function changeReturnCorrection({
	returnId,
	userId,
	now,
	isIssued,
}: ReturnCorrectionRequest): Promise<SetReturnCorrectionResult> {
	return setReturnCorrection({ returnId, userId, issuedAt: now, isIssued });
}

/**
 * Zaznacza albo odznacza zwrot płatności; osoba i czas zapisują się tylko przy zaznaczeniu.
 *
 * @remarks Nie sprawdza roli: wywołujący (akcja) musi wymusić administratora. Usuniętego zwrotu nie da się zmienić: wynik `deleted`, bez zmian.
 */
function changeReturnRefund({
	returnId,
	userId,
	now,
	isIssued,
}: ReturnCorrectionRequest): Promise<SetReturnRefundResult> {
	return setReturnRefund({ returnId, userId, issuedAt: now, isIssued });
}

/**
 * Zwraca znaczniki zwrotu płatności tylko administratorowi; dla innej roli wynik jest pusty i baza nie jest odpytywana.
 */
async function getReturnRefunds({
	returnIds,
	viewerRole,
}: RefundsRequest): Promise<RefundByReturnId> {
	if (viewerRole !== 'admin') {
		return {};
	}

	return findRefundsByReturnIds(returnIds);
}

/**
 * Zwraca także usunięty zwrot (wtedy `deletion` mówi kto i kiedy).
 */
async function getReturn(returnId: number): Promise<ReturnDetails | null> {
	const returnRecord = await findReturnById(returnId);

	if (!returnRecord) {
		return null;
	}

	return { ...returnRecord, events: await findReturnEvents(returnId) };
}

/**
 * Usunięte zwroty są pomijane; `previousReturnId` to wiersz nad bieżącym, `nextReturnId` pod nim, a `null` oznacza koniec listy.
 */
function getReturnNeighbors(
	returnId: number,
	{ scope, now }: NeighborsRequest,
): Promise<ReturnNeighbors> {
	return findReturnNeighbors(
		returnId,
		toReturnsListCriteria(scope, toWarsawDateKey(now)),
	);
}

function getReturnRecord(returnId: number): Promise<ReturnRecord | null> {
	return findReturnById(returnId);
}

/**
 * Zwraca zwroty przyjęte danego dnia (strefa Europe/Warsaw) w wybranej kolejności, z liczbą pełnych i częściowych.
 *
 * @remarks Podsumowanie (poza `withoutCorrection`) liczy zwroty po filtrze korekty, czyli te, które są na liście.
 * `withoutCorrection` obejmuje cały dzień niezależnie od filtra.
 */
async function getReturnsOfDay(scope: DayScope): Promise<DayReturns> {
	const { date, correction } = scope;
	const allDayReturns = await findReturnsInScope(
		toReturnsListCriteria({ ...scope, range: 'day', correction: 'all' }, date),
	);
	const dayReturns = allDayReturns.filter(({ correction: issuedCorrection }) =>
		correctionFilterPredicateByFilter[correction](issuedCorrection),
	);
	const full = dayReturns.filter(({ kind }) => kind === 'full').length;

	return {
		date,
		returns: dayReturns,
		summary: {
			total: dayReturns.length,
			full,
			partial: dayReturns.length - full,
			withoutCorrection: allDayReturns.filter(
				({ correction: issuedCorrection }) => issuedCorrection === null,
			).length,
		},
	};
}

/**
 * Zwraca jedną stronę zwrotów z zakresu listy (7 dni, 30 dni, wszystkie) z wyszukiwaniem i filtrem korekty.
 *
 * @remarks Granice zakresu liczone są od dzisiejszego dnia w Polsce według `now`.
 */
function getReturnsPage({
	scope,
	page,
	now,
}: ReturnsPageRequest): Promise<Page<ReturnRecord>> {
	return findReturnsPage(toReturnsListCriteria(scope, toWarsawDateKey(now)), {
		page,
		pageSize: RETURNS_PAGE_SIZE,
	});
}

/**
 * Uzupełnia w zwrotach bez kopii danych zamówienia nazwisko klienta, numer ZO i kod WMS.
 *
 * @remarks Dane bierze z indeksu, a zamówienia spoza indeksu z BaseLinkera (po jednym wywołaniu na zamówienie,
 * z przerwą klienta API), więc przy wielu starych zwrotach trwa kilka minut. Zamówienia, których nie udało się
 * odczytać, zwraca w `missingOrderIds` i zostawia bez zmian; ponowne uruchomienie spróbuje je jeszcze raz.
 */
async function fillMissingReturnSnapshots(
	now: Date,
): Promise<SnapshotBackfillSummary> {
	const summary: SnapshotBackfillSummary = {
		checkedReturns: 0,
		filledReturns: 0,
		missingOrderIds: [],
	};
	let batch = await findReturnsWithoutSnapshot({
		afterReturnId: 0,
		limit: SNAPSHOT_BACKFILL_BATCH_SIZE,
	});

	while (batch.length > 0) {
		for (const { id, orderId } of batch) {
			const details = await getOrderDetails(orderId, now);
			summary.checkedReturns += 1;

			if (details.status !== 'found') {
				summary.missingOrderIds.push(orderId);
				continue;
			}

			const { customerName, waproOrderNumber, wmsCode } = details.order;
			await updateReturnSnapshot({
				returnId: id,
				snapshot: { customerName, waproOrderNumber, wmsCode },
			});
			summary.filledReturns += 1;
		}

		batch = await findReturnsWithoutSnapshot({
			afterReturnId: batch[batch.length - 1].id,
			limit: SNAPSHOT_BACKFILL_BATCH_SIZE,
		});
	}

	return summary;
}

async function exportReturnsOfDay(date: string): Promise<CsvFile> {
	const { returns } = await getReturnsOfDay({
		...defaultReturnsListFilters,
		date,
	});

	return { fileName: `zwroty-${date}.csv`, content: buildReturnsCsv(returns) };
}

function toDuplicateResult(returnRecord: ReturnRecord): CreateReturnResult {
	return {
		status: 'duplicate',
		returnRecord,
		existingReturn: toDuplicateReturnWarning(returnRecord),
	};
}

function toReturnItems(order: OrderDetails): NewReturnItem[] {
	return order.items.map((item) => ({
		position: item.position,
		orderProductId: item.orderProductId,
		name: item.name,
		ean: item.ean,
		sku: item.sku,
		quantityOrdered: item.quantity,
		quantityReceived: item.quantity,
		condition: 'accepted',
	}));
}

export {
	changeReturnCorrection,
	changeReturnRefund,
	createReturn,
	deleteReturn,
	exportReturnsOfDay,
	fillMissingReturnSnapshots,
	getReturn,
	getReturnNeighbors,
	getReturnRecord,
	getReturnRefunds,
	getReturnsOfDay,
	getReturnsPage,
	restoreReturn,
	updateReturn,
};
