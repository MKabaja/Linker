import { describe, expect, it } from 'vitest';
import {
	checkTypedSuffix,
	decideAfterTraceSearch,
	toTypedSearchOutcome,
} from '@/features/returns/components/returns-scanner/manual-entry/manual-entry-steps';
import type { SearchResponse } from '@/features/returns/model/scanning/order-search.types';
import type { TypedNumberCandidate } from '@/features/returns/model/scanning/typed-number.types';
import { KOZACKA_SHOP } from '@/features/returns/utils/matching/__tests__/fixtures.test-helper';
import { readsFromManual } from '@/features/returns/utils/reading/read-classifier';

const TYPED_CANDIDATE: TypedNumberCandidate = {
	orderId: 356294791,
	packageNumber: '620999667432432409166164',
	returnReference: null,
	customerName: 'JAN KOWALSKI',
	orderedAt: '2026-11-20T10:00:00.000Z',
	existingReturn: null,
};

function makeResponse(decision: SearchResponse['decision']): SearchResponse {
	return {
		decision,
		threshold: 13,
		candidates: [],
		traces: [],
		indexSize: 10_000,
	};
}

describe('decideAfterTraceSearch', () => {
	const nameReads = readsFromManual('Jan Kowalski', KOZACKA_SHOP);
	const phoneReads = readsFromManual('600100200', KOZACKA_SHOP);

	it('nieudane wyszukiwanie prosi o ponowienie', () => {
		const step = decideAfterTraceSearch(phoneReads, null);

		expect(step).toEqual({
			kind: 'show-message',
			message: 'Nie udało się wyszukać. Spróbuj ponownie.',
		});
	});

	it('kilku kandydatów otwiera listę do wyboru', () => {
		expect(
			decideAfterTraceSearch(nameReads, makeResponse('candidates')),
		).toEqual({
			kind: 'open-candidates',
		});
	});

	it('samo imię i nazwisko bez wyniku kończy się komunikatem, bez szukania po końcówce numeru', () => {
		const step = decideAfterTraceSearch(nameReads, makeResponse('none'));

		expect(step).toEqual({
			kind: 'show-message',
			message: 'Nie znaleziono zamówienia dla tego imienia i nazwiska.',
		});
	});

	it('numer bez wyniku przechodzi do szukania po końcówce numeru paczki', () => {
		expect(decideAfterTraceSearch(phoneReads, makeResponse('none'))).toEqual({
			kind: 'search-typed-number',
		});
	});

	it('imię wpisane razem z numerem bez wyniku też szuka dalej po końcówce numeru', () => {
		const mixedReads = readsFromManual('Jan Kowalski, 600100200', KOZACKA_SHOP);

		expect(decideAfterTraceSearch(mixedReads, makeResponse('none'))).toEqual({
			kind: 'search-typed-number',
		});
	});
});

describe('checkTypedSuffix', () => {
	it('odrzuca końcówkę krótszą niż 4 znaki po normalizacji', () => {
		expect(checkTypedSuffix('a-1 2').status).toBe('failed');
	});

	it('przyjmuje 4 znaki po normalizacji', () => {
		expect(checkTypedSuffix('ab-1 2')).toEqual({
			status: 'ok',
			suffix: 'AB12',
		});
	});
});

describe('toTypedSearchOutcome', () => {
	it('błąd wyszukiwania prosi o ponowienie', () => {
		expect(toTypedSearchOutcome({ status: 'invalid' }, 'AB12')).toEqual({
			status: 'failed',
			message: 'Nie udało się wyszukać. Spróbuj ponownie.',
		});
	});

	it('brak wyników odsyła do listy oczekujących zwrotów', () => {
		const outcome = toTypedSearchOutcome(
			{ status: 'ok', candidates: [] },
			'AB12',
		);

		expect(outcome).toEqual({
			status: 'failed',
			message:
				'Nic nie znaleziono dla wpisanego numeru. Spróbuj z listy oczekujących zwrotów.',
		});
	});

	it('znalezione zamówienia trafiają na listę z wpisaną końcówką', () => {
		const outcome = toTypedSearchOutcome(
			{ status: 'ok', candidates: [TYPED_CANDIDATE] },
			'6164',
		);

		expect(outcome).toEqual({
			status: 'found',
			search: { suffix: '6164', candidates: [TYPED_CANDIDATE] },
		});
	});
});
