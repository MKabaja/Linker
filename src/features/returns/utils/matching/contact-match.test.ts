import { describe, expect, it } from 'vitest';
import {
	matchName,
	matchPhone,
} from '@/features/returns/utils/matching/contact-match';
import { parsePhoneMask } from '@/features/returns/utils/matching/pattern-parser';

describe('matchName', () => {
	it('dowolna kolejność imienia i nazwiska', () => {
		expect(matchName(['m', 'ka'], 'monika', 'kalina')).toBe(true);
		expect(matchName(['ka', 'm'], 'monika', 'kalina')).toBe(true);
		expect(matchName(['m', 'ka'], 'monika', 'nowak')).toBe(false);
		expect(matchName([], 'monika', 'kalina')).toBe(false);
		expect(matchName(['kal'], 'monika', 'kalina')).toBe(true);
		expect(matchName(['ko', 'nowak'], 'jan', 'kowalska-nowak')).toBe(true);
		expect(matchName(['ko', 'ko'], 'jan', 'kowalska-nowak')).toBe(false);
	});
});

describe('matchPhone', () => {
	it('telefon: wzorzec pozycyjny i kotwice', () => {
		expect(matchPhone(parsePhoneMask('7320***83'), '732012383')).toBe(0);
		expect(
			matchPhone(
				{ pattern: null, anchored: { prefix: '732', suffix: '3' } },
				'732012383',
			),
		).toBe(0);
		expect(
			matchPhone(
				{ pattern: null, anchored: { prefix: '732', suffix: '4' } },
				'732012383',
				1,
			),
		).toBe(1);
		expect(
			matchPhone(
				{ pattern: null, anchored: { prefix: '733', suffix: '4' } },
				'732012383',
				1,
			),
		).toBe(Number.POSITIVE_INFINITY);
		expect(matchPhone(parsePhoneMask('7320***99'), '732012383', 0.5)).toBe(
			Number.POSITIVE_INFINITY,
		);
		expect(matchPhone(parsePhoneMask('7320***83'), '')).toBe(
			Number.POSITIVE_INFINITY,
		);
		expect(matchPhone({ pattern: null, anchored: null }, '732012383')).toBe(
			Number.POSITIVE_INFINITY,
		);
		expect(
			matchPhone(
				{ pattern: null, anchored: { prefix: '73201', suffix: '12383' } },
				'732012383',
			),
		).toBe(Number.POSITIVE_INFINITY);
	});
});
