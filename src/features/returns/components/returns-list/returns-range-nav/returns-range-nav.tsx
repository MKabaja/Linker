import { ReturnsDatePicker } from '@/features/returns/components/returns-list/returns-date-picker';
import { ReturnsSegmentNav } from '@/features/returns/components/returns-list/returns-segment-nav';
import {
	RETURNS_RANGES,
	rangeLabelByRange,
} from '@/features/returns/model/returns/returns-list.constants';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
import { toReturnsListSearch } from '@/features/returns/utils/returns/returns-list-query';

type ReturnsRangeNavProps = {
	scope: ReturnsListScope;
	todayDateKey: string;
};

export function ReturnsRangeNav({ scope, todayDateKey }: ReturnsRangeNavProps) {
	return (
		<ReturnsSegmentNav
			label="Zakres"
			options={RETURNS_RANGES.map((range) =>
				range === 'day'
					? {
							kind: 'element',
							key: range,
							isActive: scope.range === range,
							element: (
								<ReturnsDatePicker scope={scope} todayDateKey={todayDateKey} />
							),
						}
					: {
							kind: 'link',
							key: range,
							label: rangeLabelByRange[range],
							href: `/returns${toReturnsListSearch({ ...scope, range, date: undefined })}`,
							isActive: scope.range === range,
						},
			)}
		/>
	);
}
