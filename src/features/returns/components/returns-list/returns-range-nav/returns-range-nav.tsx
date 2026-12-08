import { ReturnsSegmentNav } from '@/features/returns/components/returns-list/returns-segment-nav';
import {
	RETURNS_RANGES,
	rangeLabelByRange,
} from '@/features/returns/model/returns/returns-list.constants';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
import { toReturnsListSearch } from '@/features/returns/utils/returns/returns-list-query';

type ReturnsRangeNavProps = { scope: ReturnsListScope };

export function ReturnsRangeNav({ scope }: ReturnsRangeNavProps) {
	return (
		<ReturnsSegmentNav
			label="Zakres dni"
			options={RETURNS_RANGES.map((range) => ({
				key: range,
				label: rangeLabelByRange[range],
				href: `/returns${toReturnsListSearch({
					...scope,
					range,
					date: range === 'day' ? scope.date : undefined,
				})}`,
				isActive: scope.range === range,
			}))}
		/>
	);
}
