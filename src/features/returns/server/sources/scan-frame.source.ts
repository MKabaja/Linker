import 'server-only';
import { mkdir, readdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import {
	EVENT_LOG_DIRECTORY,
	EVENT_LOG_RETENTION_DAYS,
	IS_EVENT_LOG_ENABLED,
} from '@/features/returns/server/sources/event-log.config';
import {
	selectExpiredFrameFiles,
	toFrameFileName,
} from '@/features/returns/utils/scan-frame-files';
import { getProcessSingleton } from '@/shared/lib/process-singleton';
import { toWarsawDateKey } from '@/shared/lib/warsaw-time';

const FRAMES_DIRECTORY = path.join(EVENT_LOG_DIRECTORY, 'frames');
const MAX_REMEMBERED_SCANS = 20;
const FRAME_TTL_MILLISECONDS = 30 * 60_000;

type RememberedFrame = { image: Buffer; lineCount: number; savedAtMs: number };

type FrameByScanId = Map<string, RememberedFrame>;

type FrameCandidate = {
	scanId: string;
	image: Buffer;
	lineCount: number;
	nowMs: number;
};

const frameByScanId = getProcessSingleton<FrameByScanId>(
	'returns.scan-frames',
	() => new Map(),
);

/**
 * Zapamiętuje w pamięci klatkę skanu, jeśli OCR odczytał z niej co najmniej tyle linii co z dotychczasowej.
 *
 * @remarks
 * Działa tylko przy włączonym dzienniku zdarzeń i `scanId` w formacie UUID. Trzyma najwyżej 20 skanów
 * i zapomina klatki starsze niż 30 minut.
 */
function rememberScanFrame({
	scanId,
	image,
	lineCount,
	nowMs,
}: FrameCandidate): void {
	if (!IS_EVENT_LOG_ENABLED || !z.uuid().safeParse(scanId).success) {
		return;
	}
	forgetStaleFrames(nowMs);
	const current = frameByScanId.get(scanId);
	if (current && current.lineCount > lineCount) {
		return;
	}
	frameByScanId.delete(scanId);
	frameByScanId.set(scanId, { image, lineCount, savedAtMs: nowMs });
	if (frameByScanId.size > MAX_REMEMBERED_SCANS) {
		const oldestScanId = frameByScanId.keys().next().value;
		if (oldestScanId !== undefined) {
			frameByScanId.delete(oldestScanId);
		}
	}
}

/**
 * Zapisuje zapamiętaną klatkę skanu do `<katalog dziennika>/frames/<YYYY-MM-DD>_<scanId>.jpg` i zwalnia ją z pamięci.
 *
 * @returns Ścieżkę względem katalogu dziennika albo `null`, gdy klatki nie ma lub zapis się nie udał.
 * @remarks Nie rzuca. Przy okazji usuwa klatki starsze niż retencja dziennika (30 dni).
 */
async function saveScanFrame(
	scanId: string,
	now: Date,
): Promise<string | null> {
	const frame = frameByScanId.get(scanId);
	frameByScanId.delete(scanId);
	if (!frame) {
		return null;
	}
	const dayKey = toWarsawDateKey(now);
	const fileName = toFrameFileName(dayKey, scanId);
	try {
		await mkdir(FRAMES_DIRECTORY, { recursive: true });
		await writeFile(path.join(FRAMES_DIRECTORY, fileName), frame.image);
		await removeExpiredFrames(dayKey);
		return path.posix.join('frames', fileName);
	} catch (error) {
		console.warn(
			'Nie udało się zapisać klatki skanu.',
			error instanceof Error ? error.message : 'nieznany błąd',
		);
		return null;
	}
}

/**
 * Zwalnia z pamięci klatkę skanu bez zapisu (np. po dopasowaniu automatycznym).
 */
function discardScanFrame(scanId: string): void {
	frameByScanId.delete(scanId);
}

function forgetStaleFrames(nowMs: number): void {
	for (const [scanId, frame] of frameByScanId) {
		if (nowMs - frame.savedAtMs > FRAME_TTL_MILLISECONDS) {
			frameByScanId.delete(scanId);
		}
	}
}

async function removeExpiredFrames(todayKey: string): Promise<void> {
	const expiredFileNames = selectExpiredFrameFiles({
		fileNames: await readdir(FRAMES_DIRECTORY),
		todayKey,
		retentionDays: EVENT_LOG_RETENTION_DAYS,
	});
	await Promise.all(
		expiredFileNames.map((fileName) =>
			unlink(path.join(FRAMES_DIRECTORY, fileName)),
		),
	);
}

export { discardScanFrame, rememberScanFrame, saveScanFrame };
