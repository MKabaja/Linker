import { describe, expect, it } from 'vitest';
import {
	selectExpiredFrameFiles,
	toFrameFileName,
} from '@/features/returns/utils/scan-frame-files';

const SCAN_ID = '3c416f10-78d8-46fb-a1e5-07de8077255a';

describe('pliki klatek skanów', () => {
	it('nazwa pliku zawiera dzień i identyfikator skanu', () => {
		expect(toFrameFileName('2026-12-01', SCAN_ID)).toBe(
			`2026-12-01_${SCAN_ID}.jpg`,
		);
	});

	it('wybiera tylko klatki starsze niż retencja i zostawia obce pliki', () => {
		const fileNames = [
			toFrameFileName('2026-10-30', SCAN_ID),
			toFrameFileName('2026-11-01', SCAN_ID),
			'notatka.txt',
			'2026-10-01.jsonl',
		];

		expect(
			selectExpiredFrameFiles({
				fileNames,
				todayKey: '2026-12-01',
				retentionDays: 30,
			}),
		).toEqual([toFrameFileName('2026-10-30', SCAN_ID)]);
	});
});
