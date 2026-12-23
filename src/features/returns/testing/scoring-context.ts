import type { ScoringOptions } from '@/features/returns/model/scanning/order-scoring.types';
import { shopMatchingConfigByProfile } from '@/features/returns/model/scanning/shop-profiles.constants';

const NOW_MS = Date.UTC(2026, 10, 18, 12);
const SECONDS_PER_DAY = 86_400;
const SHIPPING_STATUS = 900;
const OTHER_STATUS = 100;

const KOZACKA_SHOP = shopMatchingConfigByProfile.kozacka;

const SCORING_OPTIONS: ScoringOptions = {
	nowMs: NOW_MS,
	shop: { ...KOZACKA_SHOP, shippingStatusIds: [SHIPPING_STATUS] },
};

export {
	KOZACKA_SHOP,
	NOW_MS,
	OTHER_STATUS,
	SCORING_OPTIONS,
	SECONDS_PER_DAY,
	SHIPPING_STATUS,
};
