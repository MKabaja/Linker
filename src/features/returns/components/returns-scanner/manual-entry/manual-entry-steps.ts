import type { SearchResponse } from '@/features/returns/model/scanning/order-search.types';
import type { RawRead } from '@/features/returns/model/scanning/traces.types';
import type {
	TypedNumberCandidate,
	TypedNumberSearchResult,
} from '@/features/returns/model/scanning/typed-number.types';
import { MIN_SUFFIX_LENGTH } from '@/features/returns/utils/matching/package-suffix-search';
import { normalizeCode } from '@/features/returns/utils/normalize-text';

const SEARCH_FAILED_MESSAGE = 'Nie udało się wyszukać. Spróbuj ponownie.';

type TraceSearchStep =
	| { kind: 'show-message'; message: string }
	| { kind: 'open-candidates' }
	| { kind: 'search-typed-number' };

type TypedSearch = { suffix: string; candidates: TypedNumberCandidate[] };

type TypedSuffixCheck =
	| { status: 'ok'; suffix: string }
	| { status: 'failed'; message: string };

type TypedSearchOutcome =
	| { status: 'found'; search: TypedSearch }
	| { status: 'failed'; message: string };

function decideAfterTraceSearch(
	reads: RawRead[],
	result: SearchResponse | null,
): TraceSearchStep {
	if (!result) {
		return { kind: 'show-message', message: SEARCH_FAILED_MESSAGE };
	}
	if (result.decision === 'candidates') {
		return { kind: 'open-candidates' };
	}
	if (reads.every((read) => read.kind === 'name')) {
		return {
			kind: 'show-message',
			message: 'Nie znaleziono zamówienia dla tego imienia i nazwiska.',
		};
	}
	return { kind: 'search-typed-number' };
}

function checkTypedSuffix(text: string): TypedSuffixCheck {
	const suffix = normalizeCode(text);
	if (suffix.length < MIN_SUFFIX_LENGTH) {
		return {
			status: 'failed',
			message:
				'Nie rozpoznano numeru. Wpisz co najmniej 4 ostatnie znaki numeru paczki, kod zwrotu, numer zamówienia, ID zewnętrzne albo telefon.',
		};
	}
	return { status: 'ok', suffix };
}

function toTypedSearchOutcome(
	result: TypedNumberSearchResult,
	suffix: string,
): TypedSearchOutcome {
	if (result.status !== 'ok') {
		return { status: 'failed', message: SEARCH_FAILED_MESSAGE };
	}
	if (result.candidates.length === 0) {
		return {
			status: 'failed',
			message:
				'Nic nie znaleziono dla wpisanego numeru. Spróbuj z listy oczekujących zwrotów.',
		};
	}
	return { status: 'found', search: { suffix, candidates: result.candidates } };
}

export {
	checkTypedSuffix,
	decideAfterTraceSearch,
	type TypedSearch,
	type TypedSearchOutcome,
	toTypedSearchOutcome,
};
