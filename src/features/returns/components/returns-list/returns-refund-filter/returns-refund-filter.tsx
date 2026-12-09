import { ReturnsSegmentNav } from '@/features/returns/components/returns-list/returns-segment-nav';
import {
	RETURNS_REFUND_FILTERS,
	refundFilterLabelByFilter,
} from '@/features/returns/model/returns/returns-list.constants';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
import { toReturnsListSearch } from '@/features/returns/utils/returns/returns-list-query';

type ReturnsRefundFilterNavProps = { scope: ReturnsListScope };

export function ReturnsRefundFilterNav({ scope }: ReturnsRefundFilterNavProps) {
	return (
		<ReturnsSegmentNav
			label="Płatność"
			options={RETURNS_REFUND_FILTERS.map((refund) => ({
				kind: 'link',
				key: refund,
				label: refundFilterLabelByFilter[refund],
				href: `/returns${toReturnsListSearch({ ...scope, refund })}`,
				isActive: scope.refund === refund,
			}))}
		/>
	);
}
