type CalendarWeek = (string | null)[];

const DAYS_IN_WEEK = 7;
const MILLISECONDS_IN_DAY = 86_400_000;

const monthLabelFormat = new Intl.DateTimeFormat('pl-PL', {
	timeZone: 'UTC',
	month: 'long',
	year: 'numeric',
});

const dayLabelFormat = new Intl.DateTimeFormat('pl-PL', {
	timeZone: 'UTC',
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

const shortDayFormat = new Intl.DateTimeFormat('pl-PL', {
	timeZone: 'UTC',
	day: '2-digit',
	month: '2-digit',
});

/**
 * Dzieli miesiąc `YYYY-MM` na tygodnie od poniedziałku. Dni spoza miesiąca to `null`, dni miesiąca to `YYYY-MM-DD`.
 */
function buildCalendarWeeks(monthKey: string): CalendarWeek[] {
	const firstDay = toUtcDate(`${monthKey}-01`);
	const leadingBlankCount =
		(firstDay.getUTCDay() + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK;
	const dayCount = new Date(
		Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth() + 1, 0),
	).getUTCDate();
	const cells: (string | null)[] = [
		...Array.from({ length: leadingBlankCount }, () => null),
		...Array.from({ length: dayCount }, (_, dayIndex) =>
			addDaysToDateKey(`${monthKey}-01`, dayIndex),
		),
	];

	return Array.from(
		{ length: Math.ceil(cells.length / DAYS_IN_WEEK) },
		(_, weekIndex) => {
			const week = cells.slice(
				weekIndex * DAYS_IN_WEEK,
				(weekIndex + 1) * DAYS_IN_WEEK,
			);

			return [
				...week,
				...Array.from({ length: DAYS_IN_WEEK - week.length }, () => null),
			];
		},
	);
}

function addDaysToDateKey(dateKey: string, dayCount: number): string {
	return toDateKey(
		new Date(toUtcDate(dateKey).getTime() + dayCount * MILLISECONDS_IN_DAY),
	);
}

/**
 * Przesuwa miesiąc `YYYY-MM` o podaną liczbę miesięcy (ujemna cofa).
 */
function addMonthsToMonthKey(monthKey: string, monthCount: number): string {
	const firstDay = toUtcDate(`${monthKey}-01`);

	return toDateKey(
		new Date(
			Date.UTC(
				firstDay.getUTCFullYear(),
				firstDay.getUTCMonth() + monthCount,
				1,
			),
		),
	).slice(0, 7);
}

function toMonthKey(dateKey: string): string {
	return dateKey.slice(0, 7);
}

function formatMonthLabel(monthKey: string): string {
	return monthLabelFormat.format(toUtcDate(`${monthKey}-01`));
}

function formatDayLabel(dateKey: string): string {
	return dayLabelFormat.format(toUtcDate(dateKey));
}

function formatShortDay(dateKey: string): string {
	return shortDayFormat.format(toUtcDate(dateKey));
}

function toUtcDate(dateKey: string): Date {
	return new Date(`${dateKey}T00:00:00Z`);
}

function toDateKey(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export {
	addDaysToDateKey,
	addMonthsToMonthKey,
	buildCalendarWeeks,
	type CalendarWeek,
	formatDayLabel,
	formatMonthLabel,
	formatShortDay,
	toMonthKey,
};
