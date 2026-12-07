import { useRouter } from 'next/navigation';
import { useEffect, useEffectEvent, useRef } from 'react';
import type { UseCameraResult } from '../camera/use-camera';
import type {
	AutoMatch,
	UseTraceSearchResult,
} from '../trace-search/use-trace-search';
import { saveScanLogAction } from '@/features/returns/actions';
import type { ScanLogInput } from '@/features/returns/model/logs/scan-log.schemas';
import type { CreateReturnInput } from '@/features/returns/model/returns/returns.schemas';
import type { SearchCandidate } from '@/features/returns/model/scanning/order-search.types';
import type {
	PendingReturnView,
	TypedNumberCandidate,
} from '@/features/returns/model/scanning/typed-number.types';
import { pickScannedLabel } from '@/features/returns/utils/matching/scanned-label';
import { playHitFeedback, unlockAudio } from '../feedback/scanner-feedback';
import { showDuplicateToast, showMatchToast } from '../feedback/scanner-toast';
import type { Phase } from '../returns-scanner.types';
import type { ScanDiagnostics } from '../scan-log/scan-diagnostics';
import {
	beginScan,
	endScan,
	recordScanEvent,
} from '../scan-log/scan-event-recorder';
import { buildScanFinishedEvent } from '../scan-log/scan-events';
import { describeSaveFailure } from '../scan-messages';
import { saveReturn } from '../scanner-actions';
import { toManualCandidate } from '../trace-search/manual-candidate';

const MIN_ABORTED_SCAN_MS = 3_000;

type MatchedBy = NonNullable<CreateReturnInput['matchedBy']>;

type FinishScanInput = AutoMatch & { matchedBy: MatchedBy };

type SessionCamera = Pick<
	UseCameraResult,
	'view' | 'zoom' | 'frameSize' | 'close' | 'retry'
>;

type SessionTraceSearch = Pick<
	UseTraceSearchResult,
	'entries' | 'result' | 'stop' | 'resume'
>;

type UseScanSessionOptions = {
	diagnostics: ScanDiagnostics;
	camera: SessionCamera;
	traceSearch: SessionTraceSearch;
	setPhase: (phase: Phase) => void;
	onFinishStart: () => void;
};

type ScanSession = {
	isFinishing: () => boolean;
	finishAutoMatch: (match: AutoMatch) => void;
	pickCandidate: (candidate: SearchCandidate) => void;
	pickTypedCandidate: (candidate: TypedNumberCandidate) => void;
	pickPendingReturn: (pendingReturn: PendingReturnView) => void;
	retryAfterFailure: () => void;
};

/**
 * Prowadzi cykl życia skanu: zapisuje zwrot, dziennik skanu i zdarzenia, a po wyniku
 * przechodzi na stronę zwrotu (`router.push`) albo przywraca skanowanie po porażce.
 *
 * @remarks Przy odmontowaniu zapisuje przerwany skan, o ile trwał co najmniej 3 s
 * i nie był w trakcie zapisu. Wywołuj go po pozostałych hookach skanera, żeby zapis
 * przerwanego skanu i `endScan` wykonały się po ich sprzątaniu.
 */
export function useScanSession({
	diagnostics,
	camera,
	traceSearch,
	setPhase,
	onFinishStart,
}: UseScanSessionOptions): ScanSession {
	const router = useRouter();
	const isFinishingRef = useRef(false);
	const scanId = diagnostics.scanId;

	function recordScanFinished(scanLog: ScanLogInput) {
		recordScanEvent(
			scanId,
			buildScanFinishedEvent({
				scanLog,
				view: camera.view,
				zoom: camera.zoom?.value,
				frame: camera.frameSize,
			}),
		);
	}

	const logAbortedScan = useEffectEvent(() => {
		if (isFinishingRef.current) {
			return;
		}
		const nowMs = Date.now();
		if (nowMs - diagnostics.startedAtMs < MIN_ABORTED_SCAN_MS) {
			return;
		}
		const scanLog = diagnostics.toScanLog({
			outcome: 'aborted',
			nowMs,
			entries: traceSearch.entries,
			candidates: traceSearch.result?.candidates ?? [],
		});
		recordScanFinished(scanLog);
		void saveScanLogAction(scanLog).catch(() => undefined);
	});

	useEffect(() => {
		document.addEventListener('pointerdown', unlockAudio, { once: true });
		beginScan(scanId);
		recordScanEvent(scanId, {
			type: 'scan.started',
			viewport: {
				width: window.innerWidth,
				height: window.innerHeight,
				pixelRatio: window.devicePixelRatio,
			},
		});
		return () => {
			document.removeEventListener('pointerdown', unlockAudio);
			logAbortedScan();
			endScan(scanId);
		};
	}, [scanId]);

	function isFinishing() {
		return isFinishingRef.current;
	}

	function finishAutoMatch(match: AutoMatch) {
		void finishScan({
			...match,
			matchedBy: diagnostics.isManualEntry() ? 'manual-entry' : 'auto',
		});
	}

	function pickCandidate(candidate: SearchCandidate) {
		void finishScan({
			candidate,
			entries: traceSearch.entries,
			candidates: traceSearch.result?.candidates ?? [candidate],
			matchedBy: diagnostics.isManualEntry() ? 'manual-entry' : 'manual-pick',
		});
	}

	function pickTypedCandidate(candidate: TypedNumberCandidate) {
		const manualCandidate = toManualCandidate(candidate);
		void finishScan({
			candidate: manualCandidate,
			entries: traceSearch.entries,
			candidates: [manualCandidate],
			matchedBy: 'manual-entry',
		});
	}

	function pickPendingReturn(pendingReturn: PendingReturnView) {
		const manualCandidate = toManualCandidate({
			orderId: pendingReturn.orderId,
			existingReturn: null,
		});
		void finishScan({
			candidate: manualCandidate,
			entries: traceSearch.entries,
			candidates: [manualCandidate],
			matchedBy: 'manual-pick',
		});
	}

	function retryAfterFailure() {
		setPhase({ kind: 'scanning' });
		camera.retry();
	}

	async function finishScan({
		candidate,
		entries,
		candidates,
		matchedBy,
	}: FinishScanInput) {
		if (isFinishingRef.current) {
			return;
		}
		isFinishingRef.current = true;
		traceSearch.stop();
		playHitFeedback();
		camera.close();
		onFinishStart();
		setPhase({ kind: 'saving', orderId: candidate.orderId });
		const scanLog = diagnostics.toScanLog({
			outcome: matchedBy,
			nowMs: Date.now(),
			chosenOrderId: candidate.orderId,
			entries,
			candidates,
		});
		const candidateRank = candidates.findIndex(
			({ orderId }) => orderId === candidate.orderId,
		);
		recordScanEvent(scanId, {
			type: 'scan.decision',
			decision: matchedBy,
			orderId: candidate.orderId,
			candidateRank: candidateRank === -1 ? undefined : candidateRank,
			bits: candidate.bits,
		});
		recordScanFinished(scanLog);
		void saveScanLogAction(scanLog).catch(() => undefined);

		const result = await saveReturn({
			orderId: candidate.orderId,
			matchedBy,
			scannedLabel: pickScannedLabel({ entries, candidate }),
		});

		if (result.status === 'created') {
			endScan(scanId);
			showMatchToast({ entries, candidate });
			router.push(`/returns/${result.returnRecord.id}`);
			return;
		}
		if (result.status === 'duplicate') {
			recordScanEvent(scanId, {
				type: 'scan.decision',
				decision: 'duplicate',
				orderId: candidate.orderId,
			});
			endScan(scanId);
			showDuplicateToast({
				entries,
				candidate,
				existingReturn: result.existingReturn,
			});
			router.push(`/returns/${result.existingReturn.returnId}?duplicate=1`);
			return;
		}
		isFinishingRef.current = false;
		traceSearch.resume();
		setPhase({
			kind: 'failed',
			message: describeSaveFailure(result, candidate.orderId),
		});
	}

	return {
		isFinishing,
		finishAutoMatch,
		pickCandidate,
		pickTypedCandidate,
		pickPendingReturn,
		retryAfterFailure,
	};
}
