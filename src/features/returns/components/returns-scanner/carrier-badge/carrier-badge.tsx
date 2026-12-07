import {
	type Carrier,
	carrierLabelByCarrier,
} from '@/features/returns/utils/reading/carrier';
import { carrierBadgeVariants } from './carrier-badge.styles';

type CarrierBadgeProps = {
	carrier: Carrier;
};

export function CarrierBadge({ carrier }: CarrierBadgeProps) {
	return (
		<span className={carrierBadgeVariants({ carrier })}>
			{carrierLabelByCarrier[carrier]}
		</span>
	);
}
