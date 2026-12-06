'use client';

import { cn } from 'cn';
import { useRef, useState } from 'react';
import { useIsCoarsePointer } from '@/shared/hooks/use-is-coarse-pointer';
import { useWakeLock } from '@/shared/hooks/use-wake-lock';
import { useBarcodeLoop } from './barcode/use-barcode-loop';
import { useCamera } from './camera/use-camera';
import { useTapTarget } from './camera/use-tap-target';
import { useManualEntry } from './manual-entry/use-manual-entry';
import { useOcrLoop } from './ocr/use-ocr-loop';
import { useScanSession } from './scan-session/use-scan-session';
import { useTraceSearch } from './trace-search/use-trace-search';
import type { ShopMatchingConfig } from '@/features/returns/model/returns.types';
import { decideCameraStart } from '@/features/returns/utils/camera-start';
import type { Carrier } from '@/features/returns/utils/carrier';
import type { DetectedCode } from './barcode/barcode-reader';
import { toBarcodeReadout } from './barcode/barcode-readout';
import { returnsScannerStyles } from './returns-scanner.styles';
import type { Panel, Phase } from './returns-scanner.types';
import { createScanDiagnostics } from './scan-log/scan-diagnostics';
import { recordScanEvent } from './scan-log/scan-event-recorder';
import { describeStatus } from './scan-messages';
import { ScannerControls } from './scanner-controls/scanner-controls';
import { scannerGlassStyles } from './scanner-glass.styles';
import { ScannerNotice } from './scanner-notice/scanner-notice';
import { ScannerOverlay } from './scanner-overlay/scanner-overlay';
import { ScannerPanels } from './scanner-panels/scanner-panels';
import { ScannerStartScreen } from './scanner-start-screen/scanner-start-screen';
import { ScannerTraceList } from './scanner-trace-list/scanner-trace-list';

type ReturnsScannerProps = { shop: ShopMatchingConfig };

/**
 * Ekran skanera zwrotów: podgląd aparatu na cały ekran, odczyt kodów i OCR, szukanie zamówienia
 * i zapis zwrotu. W całym przepływie nie ma pełnego przeładowania strony, tylko `router.push`.
 */
export function ReturnsScanner({ shop }: ReturnsScannerProps) {
	const videoRef = useRef<HTMLVideoElement>(null);
	const [diagnostics] = useState(() => createScanDiagnostics(Date.now()));
	const scanId = diagnostics.scanId;
	const [phase, setPhase] = useState<Phase>({ kind: 'scanning' });
	const [panel, setPanel] = useState<Panel>('none');
	const [detectedCarrier, setDetectedCarrier] = useState<Carrier | null>(null);
	const [isOcrUnauthorized, setIsOcrUnauthorized] = useState(false);
	const [isStartRequested, setIsStartRequested] = useState(false);
	const isCoarsePointer = useIsCoarsePointer();
	const cameraStart = decideCameraStart({ isCoarsePointer, isStartRequested });
	const isCameraAllowed = cameraStart === 'allowed';

	const isScanning = phase.kind === 'scanning';
	const camera = useCamera({
		videoRef,
		isEnabled: isScanning && isCameraAllowed,
		onRestart: diagnostics.noteCameraRestart,
		onCameraLabel: diagnostics.noteCameraLabel,
	});
	const isLoopRunning = isScanning && camera.status.kind === 'ready';
	const isPaused = panel !== 'none' && panel !== 'candidates';

	const traceSearch = useTraceSearch({
		shop,
		scanId,
		onAutoMatch: (match) => session.finishAutoMatch(match),
	});
	const ocrLoop = useOcrLoop({
		shop,
		videoRef,
		isEnabled: isLoopRunning,
		isPaused,
		scanSession: scanId,
		diagnostics,
		onReads: traceSearch.addReads,
		onUnauthorized: () => setIsOcrUnauthorized(true),
	});
	const tapTarget = useTapTarget({
		onAim: (target) => {
			ocrLoop.aimAt(target);
			camera.focusAt(target.point);
		},
	});
	useBarcodeLoop({
		videoRef,
		isEnabled: isLoopRunning,
		isPaused,
		onCodes: handleCodes,
		onDetectionTime: diagnostics.noteBarcodeCall,
	});
	useWakeLock(true, {
		onIssue: (issue) =>
			recordScanEvent(scanId, { type: 'scan.wake-lock', issue }),
	});
	const session = useScanSession({
		diagnostics,
		camera,
		traceSearch,
		setPhase,
		onFinishStart: () => setPanel('none'),
	});
	const manualEntry = useManualEntry({
		shop,
		entries: traceSearch.entries,
		carrier: detectedCarrier,
		searchReads: traceSearch.searchReads,
		isFinishing: session.isFinishing,
		onSubmit: diagnostics.noteManualEntry,
		onCandidatesFound: () => setPanel('candidates'),
		onTypedCandidatesFound: () => setPanel('typed'),
	});

	function handleCodes(codes: DetectedCode[]) {
		const { reads, carriers, returnLabelBoxes } = toBarcodeReadout(
			tapTarget.preferAimed(codes),
			shop,
		);
		for (const carrier of carriers) {
			diagnostics.noteCarrier(carrier);
		}
		const lastCarrier = carriers.at(-1);
		if (lastCarrier) {
			setDetectedCarrier(lastCarrier);
		}
		for (const bbox of returnLabelBoxes) {
			ocrLoop.noteReturnLabel(bbox);
		}
		traceSearch.addReads(reads);
	}

	const candidates =
		traceSearch.result?.decision === 'candidates'
			? traceSearch.result.candidates
			: [];
	const { root, video } = returnsScannerStyles;
	const { glassButton, glassButtonAccent } = scannerGlassStyles;

	if (cameraStart === 'unknown') {
		return <div className={root} />;
	}

	return (
		<div className={root}>
			<video
				ref={videoRef}
				className={video}
				playsInline
				muted
				onPointerDown={tapTarget.aimFromPointer}
			>
				<track kind="captions" />
			</video>
			<ScannerOverlay
				entries={traceSearch.entries}
				frameSize={camera.frameSize}
				target={tapTarget.target}
			/>

			{cameraStart === 'waiting' && (
				<ScannerStartScreen
					onStart={() => setIsStartRequested(true)}
					onOpenManualEntry={() => setPanel('manual')}
				/>
			)}
			{isCameraAllowed && (
				<>
					<ScannerControls
						camera={camera}
						statusText={describeStatus(
							phase,
							camera.status.kind,
							traceSearch.entries,
						)}
						isLive={isLoopRunning}
						carrier={isScanning ? detectedCarrier : null}
						onOpenManualEntry={() => setPanel('manual')}
					>
						{candidates.length > 0 && isScanning && (
							<button
								type="button"
								className={cn(glassButton, glassButtonAccent)}
								onClick={() => setPanel('candidates')}
							>
								Kandydaci: {candidates.length}
							</button>
						)}
						<ScannerTraceList
							entries={traceSearch.entries}
							result={traceSearch.result}
						/>
					</ScannerControls>

					<ScannerNotice
						phase={phase}
						cameraErrorMessage={
							camera.status.kind === 'error' ? camera.status.message : null
						}
						problem={isOcrUnauthorized ? 'unauthorized' : traceSearch.problem}
						onRetry={
							phase.kind === 'failed' ? session.retryAfterFailure : camera.retry
						}
					/>
				</>
			)}

			<ScannerPanels
				panel={panel}
				candidates={candidates}
				typedSearch={manualEntry.typedSearch}
				onPanelChange={setPanel}
				onSubmitManualEntry={manualEntry.submit}
				onPickCandidate={session.pickCandidate}
				onPickTypedCandidate={session.pickTypedCandidate}
				onPickPendingReturn={session.pickPendingReturn}
			/>
		</div>
	);
}
