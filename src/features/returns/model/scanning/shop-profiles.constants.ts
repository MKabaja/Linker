import type { ShopMatchingConfig } from '@/features/returns/model/returns/returns.types';

const SHOP_PROFILES = ['kozacka', 'demo'] as const;

type ShopProfile = (typeof SHOP_PROFILES)[number];

type ShopMatchingConfigByProfile = Record<ShopProfile, ShopMatchingConfig>;

const shopMatchingConfigByProfile: ShopMatchingConfigByProfile = {
	kozacka: {
		postcode: '32432',
		textMarkers: ['pcim', '720', 'kozacka', 'drogeria'],
		phoneSuffix: '9093',
		phone: '880729093',
		shopNameMasks: [
			['ko'],
			['ko', 'dr'],
			['ko', 'dr', 'ko', 'dr'],
			['kr'],
			['ko', 'sp'],
			['fi'],
			['dr'],
			['oz'],
		],
		intermediaryPostcodes: ['02274'],
		intermediaryPhones: ['224933333'],
		orderIdPrefix: '3',
		orderIdLength: 9,
		shippingStatusIds: [327896, 327897, 327898, 338059, 358167, 165343],
	},
	demo: {
		postcode: '41999',
		textMarkers: ['testowice', 'testowy', 'magazynowa'],
		phoneSuffix: '0408',
		phone: '579120408',
		shopNameMasks: [['sk', 'te'], ['sk'], ['te']],
		intermediaryPostcodes: ['02274'],
		intermediaryPhones: ['224933333'],
		orderIdPrefix: '3',
		orderIdLength: 9,
		shippingStatusIds: [327896, 327897, 327898, 338059, 358167, 165343],
	},
};

export {
	SHOP_PROFILES,
	type ShopMatchingConfigByProfile,
	type ShopProfile,
	shopMatchingConfigByProfile,
};
