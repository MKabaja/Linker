import {
	createReturnAction,
	searchTypedNumberAction,
} from '@/features/returns/actions';
import type { CreateReturnInput } from '@/features/returns/model/returns/returns.schemas';
import type { TypedNumberSearchResult } from '@/features/returns/model/scanning/typed-number.types';
import type { SaveResult } from './returns-scanner.types';

const SAVE_TIMEOUT_MS = 15_000;
const TYPED_SEARCH_TIMEOUT_MS = 15_000;

async function saveReturn(input: CreateReturnInput): Promise<SaveResult> {
	return raceWithTimeout<SaveResult>(
		() => createReturnAction(input),
		{ status: 'timeout' },
		SAVE_TIMEOUT_MS,
	);
}

async function requestTypedNumber(
	input: Parameters<typeof searchTypedNumberAction>[0],
): Promise<TypedNumberSearchResult> {
	return raceWithTimeout(
		() => searchTypedNumberAction(input),
		{ status: 'invalid' },
		TYPED_SEARCH_TIMEOUT_MS,
	);
}

async function raceWithTimeout<T>(
	run: () => Promise<T>,
	fallback: NoInfer<T>,
	timeoutMs: number,
): Promise<T> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timeout = new Promise<T>((resolve) => {
		timer = setTimeout(() => resolve(fallback), timeoutMs);
	});
	try {
		return await Promise.race([run(), timeout]);
	} catch {
		return fallback;
	} finally {
		clearTimeout(timer);
	}
}

export { requestTypedNumber, saveReturn };
