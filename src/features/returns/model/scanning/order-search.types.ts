import type {
	ScoredCandidate,
	ScoreResult,
} from '@/features/returns/model/scanning/order-scoring.types';

type ExistingReturn = {
	returnId: number;
	receivedAt: string;
	receivedByName: string;
	deletedAt?: string | null;
	deletedByName?: string | null;
};

type SearchCandidate = ScoredCandidate & {
	existingReturn: ExistingReturn | null;
};

type SearchResponse = Omit<ScoreResult, 'candidates'> & {
	candidates: SearchCandidate[];
};

export type { ExistingReturn, SearchCandidate, SearchResponse };
