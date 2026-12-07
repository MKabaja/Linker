import {
	AnimatePresence,
	motion,
	type Transition,
	useReducedMotion,
} from 'motion/react';
import { useElementSize } from '@/shared/hooks/use-element-size';
import type { TapTarget } from '../camera/use-tap-target';
import { useNowMs } from './use-now-ms';
import type {
	Rect,
	TraceEntry,
} from '@/features/returns/model/scanning/traces.types';
import { isTapTargetActive } from '@/features/returns/utils/scanner/scan-plan';
import {
	mapRectToCover,
	type Size,
} from '@/features/returns/utils/scanner/scanner-geometry';
import {
	boxStyleByTraceState,
	scannerOverlayStyles,
} from './scanner-overlay.styles';

const BOX_TTL_MS = 1_500;
const CLOCK_TICK_MS = 500;
const BOX_PADDING_RATIO = 0.012;
const IDLE_RETICLE_WIDTH_RATIO = 0.62;
const IDLE_RETICLE_HEIGHT_RATIO = 0.42;
const TAP_MARKER_ENTER = { opacity: 0, scale: 1.8 };
const TAP_MARKER_VISIBLE = { opacity: 1, scale: 1 };
const TAP_MARKER_EXIT = { opacity: 0, scale: 0.8 };
const TAP_MARKER_TRANSITION: Transition = { duration: 0.25, ease: 'easeOut' };

type ScannerOverlayProps = {
	entries: TraceEntry[];
	frameSize: Size;
	target: TapTarget | null;
};

/**
 * Celownik, ramki odczytów i znacznik tapniętego celu na podglądzie. Ramki z układu klatki są przeliczane na układ ekranu
 * przy `object-fit: cover`; znikają, gdy trop nie był widziany od 1,5 s. Znacznik celu znika razem z celem.
 */
export function ScannerOverlay({
	entries,
	frameSize,
	target,
}: ScannerOverlayProps) {
	const nowMs = useNowMs(CLOCK_TICK_MS);
	const { ref, size } = useElementSize<HTMLDivElement>();
	const shouldReduceMotion = useReducedMotion();
	const { overlay, box, reticle, tapMarker } = scannerOverlayStyles;

	const visibleBoxes = entries.flatMap((entry) => {
		if (!entry.bbox || nowMs - entry.seenAt >= BOX_TTL_MS) {
			return [];
		}
		const rect = mapRectToCover({
			rect: padRect(entry.bbox, frameSize),
			frame: frameSize,
			container: size,
		});
		return rect ? [{ entry, rect }] : [];
	});
	const active = visibleBoxes.reduce<(typeof visibleBoxes)[number] | null>(
		(latest, current) =>
			!latest || current.entry.seenAt >= latest.entry.seenAt ? current : latest,
		null,
	);
	const idleRect = {
		x: (size.width * (1 - IDLE_RETICLE_WIDTH_RATIO)) / 2,
		y: (size.height * (1 - IDLE_RETICLE_HEIGHT_RATIO)) / 2,
		width: size.width * IDLE_RETICLE_WIDTH_RATIO,
		height: size.height * IDLE_RETICLE_HEIGHT_RATIO,
	};
	const targetRect =
		target && isTapTargetActive(target.tappedAtMs, nowMs)
			? mapRectToCover({
					rect: { ...target.point, width: 0, height: 0 },
					frame: frameSize,
					container: size,
				})
			: null;

	return (
		<div ref={ref} className={overlay} aria-hidden>
			{visibleBoxes
				.filter(({ entry }) => entry.id !== active?.entry.id)
				.map(({ entry, rect }) => (
					<div
						key={entry.id}
						className={`${box} ${boxStyleByTraceState[entry.state]}`}
						style={toStyle(rect)}
					/>
				))}
			<div
				className={`${reticle} ${active ? boxStyleByTraceState[active.entry.state] : 'border-white/40'}`}
				style={toStyle(active?.rect ?? idleRect)}
			/>
			<AnimatePresence>
				{target && targetRect && (
					<motion.div
						key={target.tappedAtMs}
						className={tapMarker}
						style={{ left: targetRect.x, top: targetRect.y }}
						initial={shouldReduceMotion ? false : TAP_MARKER_ENTER}
						animate={TAP_MARKER_VISIBLE}
						exit={shouldReduceMotion ? undefined : TAP_MARKER_EXIT}
						transition={TAP_MARKER_TRANSITION}
					/>
				)}
			</AnimatePresence>
		</div>
	);
}

function padRect(rect: Rect, frame: Size): Rect {
	const padding = frame.width * BOX_PADDING_RATIO;
	return {
		x: rect.x - padding,
		y: rect.y - padding,
		width: rect.width + padding * 2,
		height: rect.height + padding * 2,
	};
}

function toStyle({ x, y, width, height }: Rect) {
	return { left: x, top: y, width, height };
}
