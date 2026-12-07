import type { ScanOutcome } from '@/features/returns/model/logs/scan-log.schemas';

type ScanCandidate = { orderId: number; bits: number };

type ScanSummaryEntry = {
	outcome: ScanOutcome;
	durationMs: number;
	chosenOrderId: number | null;
	traceCount: number;
	topCandidates: ScanCandidate[];
};

type DurationPercentiles = { medianMs: number; p90Ms: number };

type FailureReasonCount = { reason: string; count: number };

type ScanCountByOutcome = Record<ScanOutcome, number>;

type ScanStats = {
	total: number;
	byOutcome: ScanCountByOutcome;
	autoRate: number | null;
	autoDuration: DurationPercentiles | null;
	foundDuration: DurationPercentiles | null;
	failureReasons: FailureReasonCount[];
};

type SaveScanLogResult = { status: 'saved' } | { status: 'invalid' };

export type {
	DurationPercentiles,
	FailureReasonCount,
	SaveScanLogResult,
	ScanCandidate,
	ScanCountByOutcome,
	ScanStats,
	ScanSummaryEntry,
};
