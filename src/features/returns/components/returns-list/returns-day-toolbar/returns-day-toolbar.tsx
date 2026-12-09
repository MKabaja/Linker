import { ChartColumn, Download, ScanLine } from 'lucide-react';
import Link from 'next/link';
import { ReturnsCorrectionFilterNav } from '@/features/returns/components/returns-list/returns-correction-filter';
import { ReturnsDatePicker } from '@/features/returns/components/returns-list/returns-date-picker';
import { ReturnsFiltersSheet } from '@/features/returns/components/returns-list/returns-filters-sheet';
import { ReturnsRangeNav } from '@/features/returns/components/returns-list/returns-range-nav';
import { ReturnsRefundFilterNav } from '@/features/returns/components/returns-list/returns-refund-filter';
import { ReturnsSearch } from '@/features/returns/components/returns-list/returns-search';
import { ReturnsSortSelect } from '@/features/returns/components/returns-list/returns-sort-select';
import { buttonVariants } from '@/shared/components/button';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
import { countChangedListFilters } from '@/features/returns/utils/returns/returns-list-query';
import {
	returnsDayToolbarLayoutVariants,
	returnsDayToolbarStyles,
} from './returns-day-toolbar.styles';

type ReturnsDayToolbarProps = {
	scope: ReturnsListScope;
	canFilterRefunds: boolean;
};

export function ReturnsDayToolbar({
	scope,
	canFilterRefunds,
}: ReturnsDayToolbarProps) {
	const { root, desktopOnly, rangeGroup, actions, secondaryLink, sheetLinks } =
		returnsDayToolbarStyles;
	const { date } = scope;
	const rangeFilter = (
		<div className={rangeGroup}>
			<ReturnsRangeNav scope={scope} />
			{date && <ReturnsDatePicker scope={{ ...scope, date }} />}
		</div>
	);
	const otherFilters = (
		<>
			<ReturnsCorrectionFilterNav scope={scope} />
			{canFilterRefunds && <ReturnsRefundFilterNav scope={scope} />}
			<ReturnsSortSelect scope={scope} />
		</>
	);
	const secondaryLinks = (
		<>
			{date && (
				<a
					href={`/api/returns/export?date=${date}`}
					download
					className={buttonVariants({
						variant: 'outline',
						className: secondaryLink,
					})}
				>
					<Download />
					Eksport CSV
				</a>
			)}
			<Link
				href="/returns/stats"
				className={buttonVariants({
					variant: 'outline',
					className: secondaryLink,
				})}
			>
				<ChartColumn />
				Statystyki
			</Link>
		</>
	);

	return (
		<div className={root}>
			<div
				className={returnsDayToolbarLayoutVariants({
					columns: canFilterRefunds ? 'withRefunds' : 'withoutRefunds',
				})}
			>
				<div className={desktopOnly}>{rangeFilter}</div>
				<ReturnsSearch scope={scope} />
				<div className={desktopOnly}>{otherFilters}</div>
				<ReturnsFiltersSheet
					changedFilterCount={countChangedListFilters(scope)}
				>
					{rangeFilter}
					{otherFilters}
					<div className={sheetLinks}>{secondaryLinks}</div>
				</ReturnsFiltersSheet>
				<div className={actions}>
					<Link
						href="/returns/scan"
						className={buttonVariants({ variant: 'accent' })}
					>
						<ScanLine />
						Skanuj
					</Link>
					<div className={desktopOnly}>{secondaryLinks}</div>
				</div>
			</div>
		</div>
	);
}
