import 'server-only';
import type { ScanLog } from '@/features/returns/model/logs/scan-log.schemas';
import type { ScanStats } from '@/features/returns/model/logs/scan-log.types';
import {
	findRecentScanSummaries,
	insertScanLog,
} from '@/features/returns/server/repositories/scan-logs.repository';
import { logReturnsEvent } from '@/features/returns/server/sources/logs/event-log.source';
import {
	discardScanFrame,
	saveScanFrame,
} from '@/features/returns/server/sources/logs/scan-frame.source';
import { summarizeScans } from '@/features/returns/utils/logs/scan-stats';

const STATS_SCAN_LIMIT = 5000;

type ScanLogRequest = { scanLog: ScanLog; user: LoggedUser };

type LoggedUser = { id: number; name: string };

/**
 * Zapisuje wpis dziennika skanów. Przy skanie innym niż automatyczny zapisuje też najlepszą klatkę etykiety
 * i dopisuje do dziennika zdarzeń `scan.frame` ze ścieżką pliku.
 */
async function saveScanLog({ scanLog, user }: ScanLogRequest): Promise<void> {
	await insertScanLog({ scanLog, userId: user.id });
	if (!scanLog.scanId) {
		return;
	}
	if (scanLog.outcome === 'auto') {
		discardScanFrame(scanLog.scanId);
		return;
	}
	const framePath = await saveScanFrame(scanLog.scanId, new Date());
	if (framePath) {
		logReturnsEvent({
			userId: user.id,
			userName: user.name,
			scanId: scanLog.scanId,
			type: 'scan.frame',
			outcome: scanLog.outcome,
			path: framePath,
		});
	}
}

/**
 * Statystyki z najwyżej 5000 ostatnich skanów.
 */
async function getScanStats(): Promise<ScanStats> {
	return summarizeScans(await findRecentScanSummaries(STATS_SCAN_LIMIT));
}

export { getScanStats, saveScanLog };
