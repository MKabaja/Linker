import type { ShopMatchingConfig } from '@/features/returns/model/returns/returns.types';
import type { TraceKind } from '@/features/returns/model/scanning/traces.types';

type IndexedOrder = {
	orderId: number;
	externalOrderId: string;
	source: string;
	statusId: number;
	dateAdd: number;
	dateConfirmed: number;
	phoneDigits: string;
	firstNameNorm: string;
	lastNameNorm: string;
	postcode: string;
	cityNorm: string;
	packageNumbers: string[];
};

type TraceContribution = {
	traceId: string;
	kind: TraceKind;
	bits: number;
	label: string;
};

type ScoredCandidate = {
	orderId: number;
	bits: number;
	isIdentified: boolean;
	reasons: TraceContribution[];
};

type ScoreDecision = 'auto' | 'candidates' | 'none';

type TraceScore = { traceId: string; matches: number; bits: number };

type ScoreResult = {
	decision: ScoreDecision;
	threshold: number;
	candidates: ScoredCandidate[];
	traces: TraceScore[];
	indexSize: number;
};

type ScoringOptions = {
	nowMs: number;
	shop: ShopMatchingConfig;
	orderIdByReturnReference?: ReadonlyMap<string, number>;
};

export type {
	IndexedOrder,
	ScoreDecision,
	ScoredCandidate,
	ScoreResult,
	ScoringOptions,
	TraceContribution,
	TraceScore,
};
