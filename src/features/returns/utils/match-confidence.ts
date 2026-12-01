import type { ScoredCandidate } from '@/features/returns/model/order-scoring.types';
import { BONUS_TRACE_ID } from '@/features/returns/model/returns.constants';
import type { TraceKind } from '@/features/returns/model/traces.types';

const HIGH_SHARE = 0.8;
const MEDIUM_SHARE = 0.5;
const PERCENT = 100;

type ConfidenceLevel = 'high' | 'medium' | 'low';

type MatchConfidence = {
	/** Szacowany udział kandydata wśród pokazanych, 0–100. */
	percent: number;
	level: ConfidenceLevel;
	/** Opis słabego dopasowania (np. „tylko kod pocztowy”) albo `null` przy tropie identyfikującym. */
	weakEvidence: string | null;
};

type ConfidenceInput = Pick<
	ScoredCandidate,
	'bits' | 'isIdentified' | 'reasons'
>;

type WeakEvidenceByKinds = Record<'postcode' | 'name' | 'mixed', string>;

const weakEvidenceByKinds: WeakEvidenceByKinds = {
	postcode: 'tylko kod pocztowy',
	name: 'tylko imię lub inicjały',
	mixed: 'tylko kod pocztowy i imię',
};

/**
 * Zamienia bity kandydatów na procent i poziom pewności czytelny dla magazynu.
 *
 * @remarks
 * Procent to udział `2^bity` kandydata w sumie po pokazanych kandydatach (1 bit przewagi = 2× większa szansa),
 * więc sumuje się do ~100% i nie mówi nic o zamówieniach spoza listy. Kandydat bez tropu identyfikującego
 * ma zawsze poziom `low` i opis słabego dopasowania, niezależnie od procentu.
 */
function estimateMatchConfidence(
	candidates: ConfidenceInput[],
): MatchConfidence[] {
	if (candidates.length === 0) {
		return [];
	}
	const maxBits = Math.max(...candidates.map(({ bits }) => bits));
	const weights = candidates.map(({ bits }) => 2 ** (bits - maxBits));
	const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);

	return candidates.map((candidate, index) => {
		const share = weights[index] / totalWeight;
		const weakEvidence = candidate.isIdentified
			? null
			: describeWeakEvidence(candidate.reasons);
		return {
			percent: Math.round(share * PERCENT),
			level: weakEvidence === null ? toLevel(share) : 'low',
			weakEvidence,
		};
	});
}

function toLevel(share: number): ConfidenceLevel {
	if (share >= HIGH_SHARE) {
		return 'high';
	}
	return share >= MEDIUM_SHARE ? 'medium' : 'low';
}

function describeWeakEvidence(reasons: ConfidenceInput['reasons']): string {
	const kinds = new Set<TraceKind>(
		reasons
			.filter(({ traceId }) => traceId !== BONUS_TRACE_ID)
			.map(({ kind }) => kind),
	);
	if (kinds.size === 1 && kinds.has('postcode')) {
		return weakEvidenceByKinds.postcode;
	}
	if (kinds.size === 1 && kinds.has('name')) {
		return weakEvidenceByKinds.name;
	}
	if (kinds.has('postcode') && kinds.has('name')) {
		return weakEvidenceByKinds.mixed;
	}
	return 'słabe dopasowanie';
}

export { type ConfidenceLevel, estimateMatchConfidence, type MatchConfidence };
