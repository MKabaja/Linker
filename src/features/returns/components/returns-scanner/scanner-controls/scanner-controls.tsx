import { cn } from 'cn';
import { Keyboard, SwitchCamera, X, ZoomIn, ZoomOut } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { UseCameraResult } from '../camera/use-camera';
import {
	type Carrier,
	carrierLabelByCarrier,
} from '@/features/returns/utils/reading/carrier';
import { viewLabelByView } from '../camera/camera-stream';
import { carrierBadgeVariants } from '../carrier-badge/carrier-badge.styles';
import { scannerGlassStyles } from '../scanner-glass.styles';
import { scannerControlsStyles } from './scanner-controls.styles';

type ScannerControlsProps = {
	camera: UseCameraResult;
	statusText: string;
	isLive: boolean;
	carrier: Carrier | null;
	onOpenManualEntry: () => void;
	children: ReactNode;
};

export function ScannerControls({
	camera,
	statusText,
	isLive,
	carrier,
	onOpenManualEntry,
	children,
}: ScannerControlsProps) {
	const {
		topBar,
		statusPill,
		statusDot,
		statusText: statusTextStyle,
		visuallyHidden,
		glassButtonStacked,
		zoomGroup,
		actions,
		bottomBar,
	} = scannerControlsStyles;
	const { glassButton } = scannerGlassStyles;
	const { zoom } = camera;
	const stackedButton = cn(glassButton, glassButtonStacked);

	return (
		<>
			<div className={topBar}>
				<Link
					href="/returns"
					className={glassButton}
					aria-label="Zamknij skaner"
				>
					<X aria-hidden />
				</Link>
				<p className={statusPill} role="status">
					<span className={statusTextStyle}>
						{isLive && <span className={statusDot} aria-hidden />}
						{statusText}
					</span>
					{carrier && (
						<span className={carrierBadgeVariants({ carrier })}>
							<span className={visuallyHidden}>Przewoźnik: </span>
							{carrierLabelByCarrier[carrier]}
						</span>
					)}
				</p>
				<span className="size-12" aria-hidden />
			</div>

			{zoom && (
				<div className={zoomGroup}>
					<button
						type="button"
						className={glassButton}
						onClick={() => camera.changeZoomBy(1)}
						disabled={zoom.value >= zoom.max}
						aria-label="Przybliż"
					>
						<ZoomIn aria-hidden />
					</button>
					<button
						type="button"
						className={glassButton}
						onClick={() => camera.changeZoomBy(-1)}
						disabled={zoom.value <= zoom.min}
						aria-label="Oddal"
					>
						<ZoomOut aria-hidden />
					</button>
				</div>
			)}

			<div className={bottomBar}>
				{children}
				<div className={actions}>
					{camera.canSwitchView ? (
						<button
							type="button"
							className={stackedButton}
							onClick={camera.toggleView}
							aria-label={`Widok: ${viewLabelByView[camera.view]}. Przełącz widok`}
						>
							<SwitchCamera aria-hidden />
							<span>Widok</span>
							<span className="text-off">{viewLabelByView[camera.view]}</span>
						</button>
					) : null}
					<button
						type="button"
						className={stackedButton}
						onClick={onOpenManualEntry}
					>
						<Keyboard aria-hidden />
						<span>Wpisz</span>
					</button>
				</div>
			</div>
		</>
	);
}
