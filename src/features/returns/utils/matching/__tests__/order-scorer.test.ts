import { describe, expect, it } from 'vitest';
import type {
	NumberTraceQuery,
	TraceQuery,
} from '@/features/returns/model/scanning/traces.types';
import {
	ALLEGRO_ONE_ORDER_ID,
	INPOST_PREFIX,
} from '@/features/returns/testing/label-codes.constants';
import { SCORING_OPTIONS } from '@/features/returns/testing/scoring.constants';
import {
	generateOrders,
	makeAllegroOneOrders,
	makeOrder,
	type OrderOverrides,
} from '@/features/returns/utils/matching/__tests__/fixtures.test-helper';
import { scoreOrders } from '@/features/returns/utils/matching/order-scorer';
import {
	parseAllegroParcelRead,
	parseNameMask,
	parseNumberRead,
	parsePhoneMask,
} from '@/features/returns/utils/matching/pattern-parser';

const BASE_ORDERS = generateOrders(10_000);
const TARGET_ID = 399_000_001;

function withTarget(overrides: OrderOverrides) {
	return [...BASE_ORDERS, makeOrder(overrides)];
}

function phoneTrace(id: string, mask: string): TraceQuery {
	return { id, kind: 'phone', ...parsePhoneMask(mask) };
}

function withDigits(text: string, digitByPosition: Record<number, string>) {
	return [...text]
		.map((char, index) => digitByPosition[index] ?? char)
		.join('');
}

function nameTrace(id: string, mask: string): TraceQuery {
	return { id, kind: 'name', prefixes: parseNameMask(mask) };
}

function packageTrace(id: string, text: string): NumberTraceQuery {
	return { id, kind: 'package', pattern: parseNumberRead(text) };
}

describe('scoreOrders', () => {
	it('odczyt z jedną cyfrą 5 zamiast 6 trafia właściwy numer (auto)', () => {
		const number = `${INPOST_PREFIX}61234567890166`;
		const orders = withTarget({ orderId: TARGET_ID, packageNumbers: [number] });
		const misread = `${number.slice(0, -2)}56`;

		const result = scoreOrders(
			[packageTrace('p', misread)],
			orders,
			SCORING_OPTIONS,
		);

		expect(result.decision).toBe('auto');
		expect(result.candidates[0].orderId).toBe(TARGET_ID);
		expect(result.candidates[0].reasons[0].label).toMatch(/1 cyfra różna/);
	});

	it('prefiks InPost sam nie trafia w nic konkretnego (≈ 0 bitów)', () => {
		const result = scoreOrders(
			[packageTrace('p', INPOST_PREFIX)],
			BASE_ORDERS,
			SCORING_OPTIONS,
		);

		expect(result.traces[0].matches).toBeGreaterThan(1000);
		expect(result.traces[0].bits).toBeLessThan(1);
		expect(result.decision).toBe('none');
	});

	it('telefon z 6 znanymi cyframi wygrywa sam', () => {
		const orders = withTarget({ orderId: TARGET_ID, phoneDigits: '732012383' });

		const result = scoreOrders(
			[phoneTrace('t', '7320***83')],
			orders,
			SCORING_OPTIONS,
		);

		expect(result.decision).toBe('auto');
		expect(result.candidates[0].orderId).toBe(TARGET_ID);
		expect(result.candidates[0].reasons[0].label).toBe('telefon 7320___83');
	});

	it('same inicjały nie przekraczają progu', () => {
		const orders = withTarget({
			orderId: TARGET_ID,
			firstNameNorm: 'monika',
			lastNameNorm: 'kalina',
		});

		const result = scoreOrders(
			[nameTrace('n', 'm*** ka***')],
			orders,
			SCORING_OPTIONS,
		);

		expect(
			result.candidates.every((candidate) => candidate.bits < result.threshold),
		).toBe(true);
		expect(result.decision).toBe('candidates');
	});

	it('inicjały i 2 cyfry telefonu razem przekraczają próg', () => {
		const orders = withTarget({
			orderId: TARGET_ID,
			firstNameNorm: 'monika',
			lastNameNorm: 'kalina',
			phoneDigits: '600000483',
		});

		const result = scoreOrders(
			[nameTrace('n', 'm*** ka***'), phoneTrace('t', '*******83')],
			orders,
			SCORING_OPTIONS,
		);

		const target = result.candidates.find(
			(candidate) => candidate.orderId === TARGET_ID,
		);
		expect(target, 'brak kandydata docelowego').toBeDefined();
		expect(target?.bits).toBeGreaterThanOrEqual(result.threshold);
		expect(result.candidates[0].orderId).toBe(TARGET_ID);
	});

	it('dwóch kandydatów z podobnym wynikiem → lista zamiast automatu', () => {
		const orders = [
			...withTarget({ orderId: TARGET_ID, phoneDigits: '732012383' }),
			makeOrder({ orderId: TARGET_ID + 1, phoneDigits: '732012393' }),
		];

		const result = scoreOrders(
			[phoneTrace('u', '732012**3'), nameTrace('n', 'xa* qu*')],
			orders,
			SCORING_OPTIONS,
		);

		expect(result.decision).toBe('candidates');
		expect(
			result.candidates
				.slice(0, 2)
				.map((candidate) => candidate.orderId)
				.sort(),
		).toEqual([TARGET_ID, TARGET_ID + 1]);
	});

	it('sam kod pocztowy, nawet unikalny, nie daje auto', () => {
		const orders = withTarget({ orderId: TARGET_ID, postcode: '27315' });

		const result = scoreOrders(
			[{ id: 'z', kind: 'postcode', pattern: [...'27315'] }],
			orders,
			SCORING_OPTIONS,
		);

		expect(result.candidates[0].orderId).toBe(TARGET_ID);
		expect(result.candidates[0].bits).toBeGreaterThanOrEqual(result.threshold);
		expect(result.decision).toBe('candidates');
	});

	it('same słabe tropy (imię, kod, krótki telefon) ponad progiem → kandydaci', () => {
		const orders = withTarget({
			orderId: TARGET_ID,
			firstNameNorm: 'monika',
			lastNameNorm: 'kalina',
			phoneDigits: '600000483',
			postcode: '31123',
		});

		const result = scoreOrders(
			[
				nameTrace('n', 'm*** ka***'),
				phoneTrace('t', '*******83'),
				{ id: 'z', kind: 'postcode', pattern: [...'31123'] },
			],
			orders,
			SCORING_OPTIONS,
		);

		expect(result.candidates[0].orderId).toBe(TARGET_ID);
		expect(result.candidates[0].bits).toBeGreaterThanOrEqual(result.threshold);
		expect(result.decision).toBe('candidates');
	});

	describe('przybliżony numer paczki z jednego odczytu OCR', () => {
		const number = `${INPOST_PREFIX}61234567890166`;
		const orders = withTarget({
			orderId: TARGET_ID,
			packageNumbers: [number],
			firstNameNorm: 'monika',
			lastNameNorm: 'kalina',
		});

		function scoreSingleRead(read: string, isSingleOcrRead: boolean) {
			return scoreOrders(
				[
					{ ...packageTrace('p', read), isSingleOcrRead },
					nameTrace('n', 'm*** ka***'),
				],
				orders,
				SCORING_OPTIONS,
			);
		}

		it('z inną cyfrą (koszt > 0,3) daje kandydatów, a z drugim głosem auto', () => {
			const misread = `${number.slice(0, -1)}4`;

			const single = scoreSingleRead(misread, true);
			const confirmed = scoreSingleRead(misread, false);

			expect(single.candidates[0].orderId).toBe(TARGET_ID);
			expect(single.decision).toBe('candidates');
			expect(confirmed.decision).toBe('auto');
		});

		it('z jedną typową pomyłką OCR (5 zamiast 6) daje auto', () => {
			const misread = `${number.slice(0, -2)}56`;

			const result = scoreSingleRead(misread, true);

			expect(result.decision).toBe('auto');
			expect(result.candidates[0].orderId).toBe(TARGET_ID);
		});

		it('z dwiema typowymi pomyłkami w ogonie czeka na drugi głos', () => {
			const misread = withDigits(number, { 13: '8', 16: '5' });

			const single = scoreSingleRead(misread, true);
			const confirmed = scoreSingleRead(misread, false);

			expect(single.candidates[0].orderId).toBe(TARGET_ID);
			expect(single.decision).toBe('candidates');
			expect(confirmed.decision).toBe('auto');
		});

		it('zła cyfra na początku (5209… zamiast 6209…) nie jest dowodem: auto przy zgodnym ogonie', () => {
			const misread = withDigits(number, { 0: '5', 22: '5' });

			const result = scoreSingleRead(misread, true);

			expect(result.decision).toBe('auto');
			expect(result.candidates[0].orderId).toBe(TARGET_ID);
		});
	});

	describe('odczyt 5209…5981 z jednego odczytu OCR przy dwóch zamówieniach z końcem …5981', () => {
		const current = `${INPOST_PREFIX}61234567895981`;
		const misread = withDigits(current, { 0: '5' });
		const olderId = TARGET_ID + 1;

		function scoreWithOlder(olderNumber: string) {
			const orders = [
				makeOrder({ orderId: olderId, packageNumbers: [olderNumber] }),
				...withTarget({ orderId: TARGET_ID, packageNumbers: [current] }),
			];
			return scoreOrders(
				[{ ...packageTrace('p', misread), isSingleOcrRead: true }],
				orders,
				SCORING_OPTIONS,
			);
		}

		it('zamówienie ze złą głową i ogonem z 1 pomyłką (ten sam bonus) nie wygrywa', () => {
			const result = scoreWithOlder(withDigits(misread, { 13: '8' }));

			expect(result.candidates[0].orderId).toBe(TARGET_ID);
		});

		it('bez właściwego numeru w indeksie zła głowa z 2 pomyłkami w ogonie daje kandydatów', () => {
			const orders = [
				...BASE_ORDERS,
				makeOrder({
					orderId: olderId,
					packageNumbers: [withDigits(misread, { 13: '8', 16: '5' })],
					dateConfirmed: 1,
				}),
			];

			const result = scoreOrders(
				[{ ...packageTrace('p', misread), isSingleOcrRead: true }],
				orders,
				SCORING_OPTIONS,
			);

			expect(result.candidates[0].orderId).toBe(olderId);
			expect(result.decision).toBe('candidates');
		});

		it('ogon niejednoznaczny (po 1 innej cyfrze do obu numerów) daje kandydatów', () => {
			const ambiguousRead = withDigits(current, { 0: '5', 20: '0' });
			const orders = [
				...withTarget({ orderId: TARGET_ID, packageNumbers: [current] }),
				makeOrder({
					orderId: olderId,
					packageNumbers: [withDigits(misread, { 20: '0', 21: '0' })],
					dateConfirmed: 1,
				}),
			];

			const result = scoreOrders(
				[packageTrace('p', ambiguousRead), nameTrace('n', 'xa* qu*')],
				orders,
				SCORING_OPTIONS,
			);

			expect(result.decision).toBe('candidates');
			expect(
				result.candidates.slice(0, 2).map((candidate) => candidate.orderId),
			).toContain(TARGET_ID);
		});
	});

	it('trop bez dopasowań daje 0 bitów', () => {
		const result = scoreOrders(
			[packageTrace('p', '999999999999999999999999')],
			BASE_ORDERS,
			SCORING_OPTIONS,
		);

		expect(result.traces[0]).toEqual({ traceId: 'p', matches: 0, bits: 0 });
		expect(result.decision).toBe('none');
	});
});

describe('scoreOrders: numery Allegro One (ZDN)', () => {
	const orders = [...BASE_ORDERS, ...makeAllegroOneOrders()];

	function allegroTrace(text: string): NumberTraceQuery {
		return {
			id: 'a',
			kind: 'package',
			pattern: parseAllegroParcelRead(text) ?? [],
			isSingleOcrRead: true,
		};
	}

	it.each([
		['A0066RM3O6', ALLEGRO_ONE_ORDER_ID],
		['AOO66RM3O6', ALLEGRO_ONE_ORDER_ID],
	])('pojedynczy odczyt OCR %s trafia auto', (text, orderId) => {
		const result = scoreOrders([allegroTrace(text)], orders, SCORING_OPTIONS);

		expect(result.decision).toBe('auto');
		expect(result.candidates[0].orderId).toBe(orderId);
	});

	it('odczyt z jedną pomyłką litery i cyfry (B/8) trafia auto', () => {
		const result = scoreOrders(
			[allegroTrace('A0065K8YU5'.replace('8', 'B'))],
			orders,
			SCORING_OPTIONS,
		);

		expect(result.decision).toBe('auto');
		expect(result.candidates[0].orderId).toBe(ALLEGRO_ONE_ORDER_ID + 2);
	});

	it('odczyt z dwiema błędnymi cyframi (nie pomyłkami OCR) nie trafia auto', () => {
		const result = scoreOrders(
			[allegroTrace('A0066RMXY6')],
			orders,
			SCORING_OPTIONS,
		);

		expect(result.decision).toBe('none');
	});

	it('inny kod z tej samej etykiety (A006A485G0) nie daje kandydata', () => {
		const result = scoreOrders(
			[allegroTrace('A006A485G0')],
			orders,
			SCORING_OPTIONS,
		);

		expect(result.decision).toBe('none');
	});
});

describe('scoreOrders: kod zwrotu Allegro', () => {
	const reference = 'NZ5J/2026';
	const trace: NumberTraceQuery = {
		id: 'r',
		kind: 'returnReference',
		pattern: [...reference],
	};

	it('kod zwrotu z mapy trafia auto w zamówienie z indeksu', () => {
		const orders = withTarget({ orderId: TARGET_ID });

		const result = scoreOrders([trace], orders, {
			...SCORING_OPTIONS,
			orderIdByReturnReference: new Map([[reference, TARGET_ID]]),
		});

		expect(result.decision).toBe('auto');
		expect(result.candidates[0].orderId).toBe(TARGET_ID);
		expect(result.candidates[0].reasons[0].label).toBe(
			`kod zwrotu ${reference}`,
		);
	});

	it('bez mapy kod zwrotu nic nie daje', () => {
		const result = scoreOrders(
			[trace],
			withTarget({ orderId: TARGET_ID }),
			SCORING_OPTIONS,
		);

		expect(result.decision).toBe('none');
	});
});
