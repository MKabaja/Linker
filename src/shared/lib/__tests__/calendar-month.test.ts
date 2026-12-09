import { describe, expect, it } from 'vitest';
import {
	addMonthsToMonthKey,
	buildCalendarWeeks,
} from '@/shared/lib/calendar-month';

describe('buildCalendarWeeks', () => {
	it('zaczyna tydzień od poniedziałku i dopełnia puste dni', () => {
		const weeks = buildCalendarWeeks('2026-12');

		expect(weeks[0]).toEqual([
			null,
			'2026-12-01',
			'2026-12-02',
			'2026-12-03',
			'2026-12-04',
			'2026-12-05',
			'2026-12-06',
		]);
		expect(weeks.at(-1)).toEqual([
			'2026-12-28',
			'2026-12-29',
			'2026-12-30',
			'2026-12-31',
			null,
			null,
			null,
		]);
	});

	it('uwzględnia 29 lutego w roku przestępnym', () => {
		expect(buildCalendarWeeks('2028-02').flat()).toContain('2028-02-29');
		expect(buildCalendarWeeks('2027-02').flat()).not.toContain('2027-02-29');
	});
});

describe('addMonthsToMonthKey', () => {
	it('przechodzi przez granicę roku', () => {
		expect(addMonthsToMonthKey('2026-12', 1)).toBe('2027-01');
		expect(addMonthsToMonthKey('2026-01', -1)).toBe('2025-12');
	});
});
