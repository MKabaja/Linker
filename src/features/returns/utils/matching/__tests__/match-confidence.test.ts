import { describe, expect, it } from 'vitest';
import { BONUS_TRACE_ID } from '@/features/returns/model/returns/returns.constants';
import type { ScoredCandidate } from '@/features/returns/model/scanning/order-scoring.types';
import { estimateMatchConfidence } from '@/features/returns/utils/matching/match-confidence';

type Reason = ScoredCandidate['reasons'][number];

function reason(kind: Reason['kind'], traceId = 't1'): Reason {
	return { traceId, kind, bits: 10, label: '' };
}

describe('pewność dopasowania', () => {
	it('różnica 2,1 bita daje ok. 81% i 19%', () => {
		const [best, second] = estimateMatchConfidence([
			{ bits: 15.2, isIdentified: true, reasons: [reason('package')] },
			{ bits: 13.1, isIdentified: true, reasons: [reason('package')] },
		]);

		expect(best).toEqual({ percent: 81, level: 'high', weakEvidence: null });
		expect(second.percent).toBe(19);
		expect(second.level).toBe('low');
	});

	it('równe bity dzielą szansę po równo', () => {
		const shares = estimateMatchConfidence([
			{ bits: 11, isIdentified: true, reasons: [reason('phone')] },
			{ bits: 11, isIdentified: true, reasons: [reason('phone')] },
		]);

		expect(shares.map(({ percent }) => percent)).toEqual([50, 50]);
		expect(shares[0].level).toBe('medium');
	});

	it('sam kod pocztowy ma zawsze niską pewność i opis, nawet gdy jest jedynym kandydatem', () => {
		const [only] = estimateMatchConfidence([
			{
				bits: 13,
				isIdentified: false,
				reasons: [reason('postcode'), reason('orderId', BONUS_TRACE_ID)],
			},
		]);

		expect(only).toEqual({
			percent: 100,
			level: 'low',
			weakEvidence: 'tylko kod pocztowy',
		});
	});

	it('kod pocztowy z imieniem to nadal słabe dopasowanie', () => {
		const [only] = estimateMatchConfidence([
			{
				bits: 20,
				isIdentified: false,
				reasons: [reason('postcode'), reason('name', 't2')],
			},
		]);

		expect(only.weakEvidence).toBe('tylko kod pocztowy i imię');

		const [nameOnly] = estimateMatchConfidence([
			{ bits: 20, isIdentified: false, reasons: [reason('name', 't2')] },
		]);
		const [otherKind] = estimateMatchConfidence([
			{ bits: 20, isIdentified: false, reasons: [reason('phone', 't3')] },
		]);
		expect(nameOnly.weakEvidence).toBe('tylko imię lub inicjały');
		expect(otherKind.weakEvidence).toBe('słabe dopasowanie');
	});
});
