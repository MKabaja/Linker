import { ChartColumn, Download, ScanLine } from 'lucide-react';
import Link from 'next/link';
import { ReturnsCorrectionFilterNav } from '@/features/returns/components/returns-list/returns-correction-filter';
import { ReturnsDatePicker } from '@/features/returns/components/returns-list/returns-date-picker';
import { ReturnsRangeNav } from '@/features/returns/components/returns-list/returns-range-nav';
import { ReturnsRefundFilterNav } from '@/features/returns/components/returns-list/returns-refund-filter';
import { ReturnsSearch } from '@/features/returns/components/returns-list/returns-search';
import { ReturnsSortSelect } from '@/features/returns/components/returns-list/returns-sort-select';
import { buttonVariants } from '@/shared/components/button';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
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
	const { root, rangeGroup, actions } = returnsDayToolbarStyles;
	const { date } = scope;

	return (
		<div className={root}>
			<div
				className={returnsDayToolbarLayoutVariants({
					columns: canFilterRefunds ? 'withRefunds' : 'withoutRefunds',
				})}
			>
				<div className={rangeGroup}>
					<ReturnsRangeNav scope={scope} />
					{date && <ReturnsDatePicker scope={{ ...scope, date }} />}
				</div>
				<ReturnsSearch scope={scope} />
				<ReturnsCorrectionFilterNav scope={scope} />
				{canFilterRefunds && <ReturnsRefundFilterNav scope={scope} />}
				<ReturnsSortSelect scope={scope} />
				<div className={actions}>
					<Link
						href="/returns/scan"
						className={buttonVariants({ variant: 'accent' })}
					>
						<ScanLine />
						Skanuj
					</Link>
					{date && (
						<a
							href={`/api/returns/export?date=${date}`}
							download
							className={buttonVariants({ variant: 'outline' })}
						>
							<Download />
							Eksport CSV
						</a>
					)}
					<Link
						href="/returns/stats"
						className={buttonVariants({ variant: 'outline' })}
					>
						<ChartColumn />
						Statystyki
					</Link>
				</div>
			</div>
		</div>
	);
}
