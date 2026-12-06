import { loadEnvConfig } from '@next/env';
import type {
	IndexedOrderItem,
	IndexedPackage,
	OrderIndexEntry,
} from '@/features/returns/model/order-index.types';
import { SEED_ORDER_SOURCE } from '@/features/returns/model/returns.constants';
import { shopMatchingConfigByProfile } from '@/features/returns/model/shop-profiles.constants';
import {
	normalizeText,
	splitFullName,
} from '@/features/returns/utils/normalize-text';
import {
	createExternalOrderId,
	packageFactories,
} from './demo/demo-identifiers';
import { createRandom, digits, pick, type Random } from './demo/demo-random';
import {
	CITIES,
	FIRST_NAMES,
	LAST_NAMES,
	PRODUCT_NAMES,
} from './demo/demo-vocabulary';

type SeedProduct = { name: string; ean: string; sku: string };

type SeedEntryRequest = {
	orderId: number;
	now: Date;
	random: Random;
	products: SeedProduct[];
	usedPackageNumbers: Set<string>;
};

type SeedItemsRequest = {
	orderId: number;
	random: Random;
	products: SeedProduct[];
};

const ORDER_COUNT = 2000;
const FIRST_ORDER_ID = 399_900_001;
const RANDOM_SEED = 20_261_125;
const MAX_AGE_DAYS = 44;
const MILLISECONDS_PER_DAY = 86_400_000;
const MULTI_PACKAGE_RATIO = 0.1;
const SAMPLE_ORDERS = 3;

main();

async function main() {
	loadEnvConfig(process.cwd());
	const { clearSeededOrders, seedOrderIndex } = await import(
		'@/features/returns/server/services/order-index-seed.service'
	);

	if (process.argv.includes('--clear')) {
		const removedOrders = await clearSeededOrders();
		console.log(`Usunięto ${removedOrders} syntetycznych zamówień.`);
		process.exit(0);
	}

	const now = new Date();
	const entries = createSeedEntries(now);
	const summary = await seedOrderIndex(entries, now);

	console.log(
		`Usunięto ${summary.removedOrders}, dodano ${summary.insertedOrders} syntetycznych zamówień (order_source = '${SEED_ORDER_SOURCE}').`,
	);
	console.log('Przykłady do testów wyszukiwania:');
	for (const { order, packages } of entries.slice(0, SAMPLE_ORDERS)) {
		const numbers = packages.map(
			(indexedPackage) => indexedPackage.packageNumber,
		);
		console.log(`  ${order.orderId}: ${numbers.join(', ')}`);
	}
	console.log('Indeks w działającym serwerze odświeży się w ciągu 2 minut.');
	process.exit(0);
}

function createSeedEntries(now: Date): OrderIndexEntry[] {
	const random = createRandom(RANDOM_SEED);
	const products = createProducts(random);
	const usedPackageNumbers = new Set<string>();

	return Array.from({ length: ORDER_COUNT }, (_, index) =>
		createEntry({
			orderId: FIRST_ORDER_ID + index,
			now,
			random,
			products,
			usedPackageNumbers,
		}),
	);
}

function createEntry({
	orderId,
	now,
	random,
	products,
	usedPackageNumbers,
}: SeedEntryRequest): OrderIndexEntry {
	const fullName = `${pick(random, FIRST_NAMES)} ${pick(random, LAST_NAMES)}`;
	const { firstName, lastName } = splitFullName(fullName, '');
	const dateAdd = new Date(
		now.getTime() - random() * MAX_AGE_DAYS * MILLISECONDS_PER_DAY,
	);
	const packageCount =
		random() < MULTI_PACKAGE_RATIO ? 2 + Math.floor(random() * 2) : 1;

	return {
		order: {
			orderId,
			externalOrderId: createExternalOrderId(random),
			source: SEED_ORDER_SOURCE,
			sourceId: 1 + Math.floor(random() * 5),
			statusId: pick(
				random,
				shopMatchingConfigByProfile.kozacka.shippingStatusIds,
			),
			dateAdd,
			dateConfirmed: new Date(dateAdd.getTime() + random() * 7_200_000),
			firstNameNormalized: firstName,
			lastNameNormalized: lastName,
			phoneDigits: `${5 + Math.floor(random() * 4)}${digits(random, 8)}`,
			postcode: digits(random, 5),
			cityNormalized: normalizeText(pick(random, CITIES)),
			waproOrderNumber: '',
			wmsCode: '',
		},
		items: createItems({ orderId, random, products }),
		packages: Array.from({ length: packageCount }, () =>
			createPackage(random, usedPackageNumbers),
		),
	};
}

function createItems({
	orderId,
	random,
	products,
}: SeedItemsRequest): IndexedOrderItem[] {
	const itemCount = 1 + Math.floor(random() * 3);

	return Array.from({ length: itemCount }, (_, position) => ({
		position,
		orderProductId: orderId * 10 + position,
		productId: '',
		...pick(random, products),
		quantity: 1 + Math.floor(random() * 3),
	}));
}

function createPackage(
	random: Random,
	usedPackageNumbers: Set<string>,
): IndexedPackage {
	const factory = pick(random, packageFactories);
	let packageNumber = factory.createNumber(random);

	while (usedPackageNumbers.has(packageNumber)) {
		packageNumber = factory.createNumber(random);
	}

	usedPackageNumbers.add(packageNumber);
	return {
		packageNumber,
		innerNumber: '',
		courierCode: factory.courierCode,
		isReturn: false,
	};
}

function createProducts(random: Random): SeedProduct[] {
	return PRODUCT_NAMES.map((name, index) => ({
		name,
		ean: `590${digits(random, 10)}`,
		sku: `SEED-${String(index + 1).padStart(3, '0')}`,
	}));
}
