'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { CalendarDays } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { returnsSegmentNavOptionVariants } from '@/features/returns/components/returns-list/returns-segment-nav/returns-segment-nav.styles';
import { Button } from '@/shared/components/button';
import { Calendar } from '@/shared/components/calendar';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
import { toReturnsListSearch } from '@/features/returns/utils/returns/returns-list-query';
import { formatShortDay } from '@/shared/lib/calendar-month';
import { returnsDatePickerStyles } from './returns-date-picker.styles';

type ReturnsDatePickerProps = {
	scope: ReturnsListScope;
	todayDateKey: string;
};

export function ReturnsDatePicker({
	scope,
	todayDateKey,
}: ReturnsDatePickerProps) {
	const router = useRouter();
	const [isOpen, setIsOpen] = useState(false);
	const popupRef = useRef<HTMLDivElement>(null);
	const { triggerIcon, overlay, popup, heading, title, description, footer } =
		returnsDatePickerStyles;
	const isActive = scope.range === 'day';
	const selectedDateKey = isActive ? scope.date : undefined;

	function showDay(dateKey: string) {
		setIsOpen(false);
		router.push(
			`/returns${toReturnsListSearch({ ...scope, range: 'day', date: dateKey })}`,
		);
	}

	return (
		<DialogPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
			<DialogPrimitive.Trigger
				aria-current={isActive ? 'page' : undefined}
				className={returnsSegmentNavOptionVariants({ isActive })}
			>
				<CalendarDays aria-hidden className={triggerIcon} />
				{selectedDateKey ? formatShortDay(selectedDateKey) : 'Dzień'}
				<span className="sr-only">, wybierz dzień</span>
			</DialogPrimitive.Trigger>
			<DialogPrimitive.Portal>
				<DialogPrimitive.Backdrop forceRender className={overlay} />
				<DialogPrimitive.Popup
					ref={popupRef}
					initialFocus={() => findFocusableDay(popupRef.current)}
					className={popup}
				>
					<div className={heading}>
						<DialogPrimitive.Title className={title}>
							Zwroty z dnia
						</DialogPrimitive.Title>
						<DialogPrimitive.Description className={description}>
							Wybierz dzień przyjęcia zwrotów. Strzałki zmieniają dzień, PageUp
							i PageDown miesiąc.
						</DialogPrimitive.Description>
					</div>
					<Calendar
						selectedDateKey={selectedDateKey}
						todayDateKey={todayDateKey}
						onSelect={showDay}
					/>
					<div className={footer}>
						<Button variant="ghost" onClick={() => showDay(todayDateKey)}>
							Dziś
						</Button>
						<DialogPrimitive.Close render={<Button variant="outline" />}>
							Zamknij
						</DialogPrimitive.Close>
					</div>
				</DialogPrimitive.Popup>
			</DialogPrimitive.Portal>
		</DialogPrimitive.Root>
	);
}

function findFocusableDay(popup: HTMLElement | null): HTMLElement | null {
	return popup?.querySelector<HTMLElement>('[data-date][tabindex="0"]') ?? null;
}
