const FRAME_FILE_NAME_PATTERN = /^(\d{4}-\d{2}-\d{2})_[0-9a-f-]{36}\.jpg$/;
const MILLISECONDS_PER_DAY = 86_400_000;

type ExpiredFramesQuery = {
	fileNames: string[];
	todayKey: string;
	retentionDays: number;
};

function toFrameFileName(dayKey: string, scanId: string): string {
	return `${dayKey}_${scanId}.jpg`;
}

/**
 * Zwraca klatki skanów starsze niż `retentionDays` dni względem `todayKey`; obce nazwy zostawia.
 */
function selectExpiredFrameFiles({
	fileNames,
	todayKey,
	retentionDays,
}: ExpiredFramesQuery): string[] {
	const cutoffMs = Date.parse(todayKey) - retentionDays * MILLISECONDS_PER_DAY;
	const cutoffKey = new Date(cutoffMs).toISOString().slice(0, 10);

	return fileNames.filter((fileName) => {
		const dayKey = FRAME_FILE_NAME_PATTERN.exec(fileName)?.[1];
		return dayKey !== undefined && dayKey < cutoffKey;
	});
}

export { selectExpiredFrameFiles, toFrameFileName };
