'use client';

import { SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/shared/components/button';
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from '@/shared/components/sheet';
import { returnsFiltersSheetStyles } from './returns-filters-sheet.styles';

type ReturnsFiltersSheetProps = {
	changedFilterCount: number;
	children: ReactNode;
};

export function ReturnsFiltersSheet({
	changedFilterCount,
	children,
}: ReturnsFiltersSheetProps) {
	const { trigger, badge, content, header, body } = returnsFiltersSheetStyles;
	const triggerLabel =
		changedFilterCount > 0
			? `Filtry i sortowanie, zmienione: ${changedFilterCount}`
			: 'Filtry i sortowanie';

	return (
		<Sheet>
			<SheetTrigger
				render={
					<Button
						variant="outline"
						size="icon"
						className={trigger}
						aria-label={triggerLabel}
					/>
				}
			>
				<SlidersHorizontal aria-hidden />
				{changedFilterCount > 0 && (
					<span aria-hidden className={badge}>
						{changedFilterCount}
					</span>
				)}
			</SheetTrigger>
			<SheetContent side="bottom" className={content}>
				<SheetHeader className={header}>
					<SheetTitle>Filtry i sortowanie</SheetTitle>
				</SheetHeader>
				<div className={body}>{children}</div>
			</SheetContent>
		</Sheet>
	);
}
