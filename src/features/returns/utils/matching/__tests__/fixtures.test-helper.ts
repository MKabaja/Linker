import type { IndexedOrder } from '@/features/returns/model/scanning/order-scoring.types';
import {
	ALLEGRO_ONE_ORDER_ID,
	ALLEGRO_ONE_PARCELS,
	INPOST_PREFIX,
} from '@/features/returns/testing/label-codes.constants';
import {
	NOW_MS,
	OTHER_STATUS,
	SECONDS_PER_DAY,
	SHIPPING_STATUS,
} from '@/features/returns/testing/scoring.constants';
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

const INDEX_DAYS = 45;
const TARGET_AGE_DAYS = 10;

type OrderOverrides = Partial<IndexedOrder> & { orderId: number };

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

export { generateOrders, makeAllegroOneOrders, makeOrder, type OrderOverrides };
