import type {
	IndexedOrder,
	ScoringOptions,
} from '@/features/returns/model/scanning/order-scoring.types';
import { shopMatchingConfigByProfile } from '@/features/returns/model/scanning/shop-profiles.constants';
import { createRandom, digits } from '@/shared/lib/random-sequence-generator';

const FIRST_NAMES = [
	'anna',
	'piotr',
	'jan',
	'ewa',
	'tomasz',
	'zofia',
	'adam',
	'ola',
	'pawel',
	'kasia',
	'monika',
	'robert',
	'beata',
	'lukasz',
	'iga',
	'dawid',
	'hanna',
	'jakub',
	'nina',
	'wiktor',
];
const LAST_NAMES = [
	'nowak',
	'lis',
	'wrona',
	'sowa',
	'zajac',
	'bak',
	'kos',
	'dudek',
	'pawlak',
	'sikora',
	'baran',
	'wilk',
	'olszak',
	'kalina',
	'gajda',
	'rutka',
	'socha',
	'tracz',
	'urban',
	'wolny',
	'zych',
	'jasny',
	'fiut',
	'pruszek',
	'adamek',
	'cichy',
	'domin',
	'ernest',
	'filipek',
	'mazur',
];

const SHIPPING_STATUS = 900;
const OTHER_STATUS = 100;
const NOW_MS = Date.UTC(2026, 10, 18, 12);
const SECONDS_PER_DAY = 86_400;
const INDEX_DAYS = 45;
const TARGET_AGE_DAYS = 10;
const INPOST_PREFIX = '6209996691';

const KOZACKA_SHOP = shopMatchingConfigByProfile.kozacka;

const SCORING_OPTIONS: ScoringOptions = {
	nowMs: NOW_MS,
	shop: { ...KOZACKA_SHOP, shippingStatusIds: [SHIPPING_STATUS] },
};

type OrderOverrides = Partial<IndexedOrder> & { orderId: number };

const LABEL_CODES = {
	inpostAllegroReturn: '600000276632432022076273',
	inpost: ['620999667432432409166164', '632432176632432034601449'],
	orlen: '2102986472869',
	dpdFull: ['%10324321055513876329U101616', '%10324321055932027487U101616'],
	dpdParcel: ['1055513876329U', '1055932027487U'],
	dhl: ['31863808287', 'JJD000030107342000000063857'],
	dhlRouting: '2LPL32432+81000000',
	allegroOne: 'A0066RM3O6',
	allegroOneOther: 'A006A485G0',
	returnReferenceText: 'Zwrot: NZ5J/2026',
} as const;

const ALLEGRO_ONE_ORDER_ID = 356_294_791;

const ALLEGRO_ONE_PARCELS = [
	'A0066RM3O6',
	'A0065KBBY3',
	'A0065K8YU5',
	'A0065KB9D7',
] as const;

/**
 * Zamówienia z prawdziwymi numerami Allegro One z indeksu; `A0066RM3O6` to zamówienie 356294791.
 */
function makeAllegroOneOrders(): IndexedOrder[] {
	return ALLEGRO_ONE_PARCELS.map((packageNumber, index) =>
		makeOrder({
			orderId: ALLEGRO_ONE_ORDER_ID + index,
			packageNumbers: [packageNumber],
		}),
	);
}

function generateOrders(count: number, seed = 42): IndexedOrder[] {
	const random = createRandom(seed);
	const nowSeconds = Math.floor(NOW_MS / 1000);
	const orders: IndexedOrder[] = [];
	for (let index = 0; index < count; index++) {
		const carrierRoll = random();
		const packageNumbers =
			carrierRoll < 0.6
				? [INPOST_PREFIX + digits(random, 14)]
				: carrierRoll < 0.85
					? [`10${digits(random, 11)}U`]
					: [];
		const date =
			nowSeconds - Math.floor(random() * INDEX_DAYS * SECONDS_PER_DAY);
		orders.push({
			orderId: 310_000_000 + index * 3 + Math.floor(random() * 3),
			externalOrderId: `${digits(random, 4)}X${digits(random, 6)}`,
			source: 'shop',
			statusId: random() < 0.7 ? SHIPPING_STATUS : OTHER_STATUS,
			dateAdd: date,
			dateConfirmed: date,
			phoneDigits:
				random() < 0.95
					? `${5 + Math.floor(random() * 4)}${digits(random, 8)}`
					: '',
			firstNameNorm: FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)],
			lastNameNorm: LAST_NAMES[Math.floor(random() * LAST_NAMES.length)],
			postcode: digits(random, 5),
			cityNorm: 'miasto',
			packageNumbers,
		});
	}
	return orders;
}

function makeOrder(overrides: OrderOverrides): IndexedOrder {
	const date = Math.floor(NOW_MS / 1000) - TARGET_AGE_DAYS * SECONDS_PER_DAY;
	return {
		externalOrderId: '',
		source: 'shop',
		statusId: SHIPPING_STATUS,
		dateAdd: date,
		dateConfirmed: date,
		phoneDigits: '',
		firstNameNorm: 'xavier',
		lastNameNorm: 'quint',
		postcode: '99999',
		cityNorm: 'miasto',
		packageNumbers: [],
		...overrides,
	};
}

export {
	ALLEGRO_ONE_ORDER_ID,
	ALLEGRO_ONE_PARCELS,
	createRandom,
	generateOrders,
	INPOST_PREFIX,
	KOZACKA_SHOP,
	LABEL_CODES,
	makeAllegroOneOrders,
	makeOrder,
	type OrderOverrides,
	SCORING_OPTIONS,
};
