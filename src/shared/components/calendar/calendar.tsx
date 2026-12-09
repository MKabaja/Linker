'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { Button } from '@/shared/components/button';
import {
	addDaysToDateKey,
	addMonthsToMonthKey,
	buildCalendarWeeks,
	formatDayLabel,
	formatMonthLabel,
	toMonthKey,
} from '@/shared/lib/calendar-month';
import { calendarDayVariants, calendarStyles } from './calendar.styles';

type CalendarProps = {
	selectedDateKey: string | undefined;
	todayDateKey: string;
	onSelect: (dateKey: string) => void;
};

type DayState = 'selected' | 'today' | 'regular';

type DayShiftByKey = Record<string, (dateKey: string) => string>;

const WEEKDAYS = [
	{ short: 'Pn', long: 'poniedziałek' },
	{ short: 'Wt', long: 'wtorek' },
	{ short: 'Śr', long: 'środa' },
	{ short: 'Cz', long: 'czwartek' },
	{ short: 'Pt', long: 'piątek' },
	{ short: 'So', long: 'sobota' },
	{ short: 'Nd', long: 'niedziela' },
];

const dayShiftByKey: DayShiftByKey = {
	ArrowLeft: (dateKey) => addDaysToDateKey(dateKey, -1),
	ArrowRight: (dateKey) => addDaysToDateKey(dateKey, 1),
	ArrowUp: (dateKey) => addDaysToDateKey(dateKey, -7),
	ArrowDown: (dateKey) => addDaysToDateKey(dateKey, 7),
	PageUp: (dateKey) => shiftByMonths(dateKey, -1),
	PageDown: (dateKey) => shiftByMonths(dateKey, 1),
};

/**
 * Kalendarz miesięczny do wyboru jednego dnia (`YYYY-MM-DD`); dni po `todayDateKey` są nieaktywne.
 *
 * @remarks
 * Strzałki przesuwają fokus o dzień lub tydzień, PageUp/PageDown o miesiąc; przejście poza miesiąc zmienia widok.
 */
export function Calendar({
	selectedDateKey,
	todayDateKey,
	onSelect,
}: CalendarProps) {
	const { root, header, monthLabel, grid, weekday, cell } = calendarStyles;
	const labelId = useId();
	const gridRef = useRef<HTMLTableElement>(null);
	const initialDateKey = selectedDateKey ?? todayDateKey;
	const [focusedDateKey, setFocusedDateKey] = useState(initialDateKey);
	const [visibleMonthKey, setVisibleMonthKey] = useState(
		toMonthKey(initialDateKey),
	);
	const todayMonthKey = toMonthKey(todayDateKey);
	const weeks = buildCalendarWeeks(visibleMonthKey);

	function showMonth(monthCount: number) {
		const monthKey = addMonthsToMonthKey(visibleMonthKey, monthCount);

		setVisibleMonthKey(monthKey);
		setFocusedDateKey(clampToToday(`${monthKey}-01`, todayDateKey));
	}

	function moveFocus(event: KeyboardEvent<HTMLTableElement>) {
		const shiftDay = dayShiftByKey[event.key];

		if (!shiftDay) {
			return;
		}

		event.preventDefault();
		const dateKey = clampToToday(shiftDay(focusedDateKey), todayDateKey);

		setFocusedDateKey(dateKey);
		setVisibleMonthKey(toMonthKey(dateKey));
		requestAnimationFrame(() =>
			gridRef.current
				?.querySelector<HTMLButtonElement>(`[data-date="${dateKey}"]`)
				?.focus(),
		);
	}

	function describeDay(dateKey: string): DayState {
		if (dateKey === selectedDateKey) {
			return 'selected';
		}

		return dateKey === todayDateKey ? 'today' : 'regular';
	}

	return (
		<div className={root}>
			<div className={header}>
				<Button
					variant="ghost"
					size="icon"
					aria-label="Poprzedni miesiąc"
					onClick={() => showMonth(-1)}
				>
					<ChevronLeft />
				</Button>
				<h3 id={labelId} aria-live="polite" className={monthLabel}>
					{formatMonthLabel(visibleMonthKey)}
				</h3>
				<Button
					variant="ghost"
					size="icon"
					aria-label="Następny miesiąc"
					disabled={visibleMonthKey >= todayMonthKey}
					onClick={() => showMonth(1)}
				>
					<ChevronRight />
				</Button>
			</div>
			<table
				ref={gridRef}
				aria-labelledby={labelId}
				className={grid}
				onKeyDown={moveFocus}
			>
				<thead>
					<tr>
						{WEEKDAYS.map(({ short, long }) => (
							<th key={short} scope="col" abbr={long} className={weekday}>
								{short}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{weeks.map((week) => (
						<tr key={week.find(Boolean)}>
							{week.map((dateKey, dayIndex) => (
								<td key={dateKey ?? `blank-${dayIndex}`} className={cell}>
									{dateKey && (
										<button
											type="button"
											data-date={dateKey}
											tabIndex={dateKey === focusedDateKey ? 0 : -1}
											disabled={dateKey > todayDateKey}
											aria-label={formatDayLabel(dateKey)}
											aria-pressed={dateKey === selectedDateKey}
											aria-current={
												dateKey === todayDateKey ? 'date' : undefined
											}
											className={calendarDayVariants({
												state: describeDay(dateKey),
											})}
											onFocus={() => setFocusedDateKey(dateKey)}
											onClick={() => onSelect(dateKey)}
										>
											{Number(dateKey.slice(8))}
										</button>
									)}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

function shiftByMonths(dateKey: string, monthCount: number): string {
	return `${addMonthsToMonthKey(toMonthKey(dateKey), monthCount)}-01`;
}

function clampToToday(dateKey: string, todayDateKey: string): string {
	return dateKey > todayDateKey ? todayDateKey : dateKey;
}
