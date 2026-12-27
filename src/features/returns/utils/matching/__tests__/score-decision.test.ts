import { describe, expect, it } from 'vitest';
import {
	NOW_MS,
	OTHER_STATUS,
	SCORING_OPTIONS,
	SECONDS_PER_DAY,
	SHIPPING_STATUS,
} from '@/features/returns/testing/scoring.constants';
import { makeOrder } from '@/features/returns/utils/matching/__tests__/fixtures.test-helper';
import { scoreOrders } from '@/features/returns/utils/matching/order-scorer';
import {
	type BonusContext,
	bonusBits,
	decide,
	type RankedOrder,
} from '@/features/returns/utils/matching/score-decision';

const NOW_SECONDS = NOW_MS / 1000;
const BONUS_CONTEXT: BonusContext = {
	nowMs: NOW_MS,
	shop: SCORING_OPTIONS.shop,
};

function ranked(...bits: number[]): RankedOrder[] {
	return bits.map((value, orderIndex) => ({ orderIndex, bits: value }));
}

function bonusFor(ageSeconds: number, statusId: number): number {
	return bonusBits(
		makeOrder({
			orderId: 1,
			dateConfirmed: NOW_SECONDS - ageSeconds,
			statusId,
		}),
		BONUS_CONTEXT,
	);
}

describe('decide', () => {
	it('auto wymaga progu i 3 bitów przewagi nad drugim kandydatem', () => {
		expect(decide(ranked(10, 7), 10)).toBe('auto');
		expect(decide(ranked(10, 7.1), 10)).toBe('candidates');
		expect(decide(ranked(9.9), 10)).toBe('candidates');
	});

	it('kandydaci zaczynają się od 40% progu', () => {
		expect(decide(ranked(4), 10)).toBe('candidates');
		expect(decide(ranked(3.9), 10)).toBe('none');
		expect(decide([], 10)).toBe('none');
	});
});

describe('bonusBits', () => {
	it('data potwierdzenia daje 0,5 bita tylko między 2 a 40 dniem, status wysyłki drugie 0,5', () => {
		expect(bonusFor(2 * SECONDS_PER_DAY, OTHER_STATUS)).toBe(0.5);
		expect(bonusFor(2 * SECONDS_PER_DAY - 1, OTHER_STATUS)).toBe(0);
		expect(bonusFor(40 * SECONDS_PER_DAY, OTHER_STATUS)).toBe(0.5);
		expect(bonusFor(40 * SECONDS_PER_DAY + 1, OTHER_STATUS)).toBe(0);
		expect(bonusFor(41 * SECONDS_PER_DAY, SHIPPING_STATUS)).toBe(0.5);
		expect(bonusFor(10 * SECONDS_PER_DAY, SHIPPING_STATUS)).toBe(1);
	});
});

describe('scoreOrders', () => {
	it('pusty indeks daje none bez kandydatów i z zerowymi tropami', () => {
		const result = scoreOrders(
			[{ id: 'p', kind: 'package', pattern: [...'620999669102333123456789'] }],
			[],
			SCORING_OPTIONS,
		);

		expect(result).toEqual({
			decision: 'none',
			threshold: 0,
			candidates: [],
			traces: [{ traceId: 'p', matches: 0, bits: 0 }],
			indexSize: 0,
		});
	});
});
