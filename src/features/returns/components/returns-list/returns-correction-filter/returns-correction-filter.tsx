import { ReturnsSegmentNav } from '@/features/returns/components/returns-list/returns-segment-nav';
import {
	correctionFilterLabelByFilter,
	RETURNS_CORRECTION_FILTERS,
} from '@/features/returns/model/returns/returns-list.constants';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
import { toReturnsListSearch } from '@/features/returns/utils/returns/returns-list-query';

type ReturnsCorrectionFilterNavProps = { scope: ReturnsListScope };

export function ReturnsCorrectionFilterNav({
	scope,
}: ReturnsCorrectionFilterNavProps) {
	return (
		<ReturnsSegmentNav
			label="Korekta"
			options={RETURNS_CORRECTION_FILTERS.map((correction) => ({
				kind: 'link',
				key: correction,
				label: correctionFilterLabelByFilter[correction],
				href: `/returns${toReturnsListSearch({ ...scope, correction })}`,
				isActive: scope.correction === correction,
			}))}
		/>
	);
}
