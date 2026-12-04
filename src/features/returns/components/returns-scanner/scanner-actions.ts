import {
	createReturnAction,
	searchTypedNumberAction,
} from '@/features/returns/actions';
import type { CreateReturnInput } from '@/features/returns/model/returns.schemas';
import type { TypedNumberSearchResult } from '@/features/returns/model/typed-number.types';
import type { SaveResult } from './returns-scanner.types';

const SAVE_TIMEOUT_MS = 15_000;

async function saveReturn(input: CreateReturnInput): Promise<SaveResult> {
	const timeout = new Promise<SaveResult>((resolve) =>
		setTimeout(() => resolve({ status: 'timeout' }), SAVE_TIMEOUT_MS),
	);
	try {
		return await Promise.race([createReturnAction(input), timeout]);
	} catch {
		return { status: 'timeout' };
	}
}

async function requestTypedNumber(
	input: Parameters<typeof searchTypedNumberAction>[0],
): Promise<TypedNumberSearchResult> {
	const timeout = new Promise<TypedNumberSearchResult>((resolve) =>
		setTimeout(() => resolve({ status: 'invalid' }), SAVE_TIMEOUT_MS),
	);
	try {
		return await Promise.race([searchTypedNumberAction(input), timeout]);
	} catch {
		return { status: 'invalid' };
	}
}

export { requestTypedNumber, saveReturn };
