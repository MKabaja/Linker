import 'server-only';
import { shopMatchingConfigByProfile } from '@/features/returns/model/scanning/shop-profiles.constants';
import type {
	BaseLinkerJournalLog,
	BaseLinkerOrder,
	BaseLinkerOrderCustomer,
	BaseLinkerOrderReturn,
	BaseLinkerOrderStatus,
	BaseLinkerPackage,
	BaseLinkerPickPackEntry,
	BaseLinkerProductImages,
	BaseLinkerShipment,
	BaseLinkerStatusEvent,
} from '@/features/returns/server/sources/baselinker/baselinker.schemas';
import {
	createRandom,
	digits,
	pick,
	type Random,
} from '@/shared/lib/random-sequence-generator';
import {
	createExternalOrderId,
	type PackageFactory,
	packageFactories,
} from './demo-identifiers';
import {
	CITIES,
	FIRST_NAMES,
	LAST_NAMES,
	PRODUCT_NAMES,
} from './demo-vocabulary';

type DemoStoreRequest = { seed: number; now: Date };

type DemoOrder = BaseLinkerOrder & BaseLinkerOrderCustomer;

type DemoPackage = BaseLinkerPackage & BaseLinkerShipment;

type DemoJournalLog = BaseLinkerJournalLog & { log_date: number };

/**
 * Magazyn danych demo w surowym kształcie odpowiedzi BaseLinkera (pola snake_case, daty w sekundach unix).
 * Listy są posortowane rosnąco po dacie (zamówienia po `date_confirmed`, dziennik po `log_id`,
 * zwroty po `return_id`), a `order_id` i `return_id` rosną razem z czasem.
 */
type DemoStore = {
	orders: DemoOrder[];
	orderById: Map<number, DemoOrder>;
	packagesByOrderId: Map<number, DemoPackage[]>;
	statusEventsByPackageId: Map<number, BaseLinkerStatusEvent[]>;
	pickPackByOrderId: Map<number, BaseLinkerPickPackEntry[]>;
	journalLogs: DemoJournalLog[];
	orderReturns: BaseLinkerOrderReturn[];
	orderStatuses: BaseLinkerOrderStatus[];
	productImagesById: Record<string, BaseLinkerProductImages>;
};

type CatalogProduct = {
	product_id: string;
	name: string;
	ean: string;
	sku: string;
};

type OrderBlueprint = {
	orderIndex: number;
	confirmedAt: number;
	random: Random;
	catalog: CatalogProduct[];
	nowSeconds: number;
	usedPackageNumbers: Set<string>;
};

type OrderBundle = {
	order: DemoOrder;
	packages: DemoPackage[];
	statusEventsByPackageId: Map<number, BaseLinkerStatusEvent[]>;
	pickPack: BaseLinkerPickPackEntry[];
	labelAt: number;
};

type PackagesRequest = {
	orderIndex: number;
	labelAt: number;
	firstFactory: PackageFactory;
	random: Random;
	nowSeconds: number;
	usedPackageNumbers: Set<string>;
};

type PackagesBundle = {
	packages: DemoPackage[];
	statusEventsByPackageId: Map<number, BaseLinkerStatusEvent[]>;
};

type ReturnRequest = {
	bundle: OrderBundle;
	random: Random;
	nowSeconds: number;
};

type OrderRequest = {
	orderId: number;
	confirmedAt: number;
	random: Random;
	catalog: CatalogProduct[];
	firstFactory: PackageFactory;
	packages: DemoPackage[];
};

type StatusEventsRequest = {
	createdAt: number;
	random: Random;
	nowSeconds: number;
};

type PickPackRequest = { random: Random; confirmedAt: number };

type DerivedRequest = {
	bundles: OrderBundle[];
	random: Random;
	nowSeconds: number;
};

type StatusEvents = [BaseLinkerStatusEvent, ...BaseLinkerStatusEvent[]];

type UnsavedOrderReturn = Omit<
	BaseLinkerOrderReturn,
	'return_id' | 'reference_number'
>;

type StringByCourierCode = Record<string, string>;

type NumberByCourierCode = Record<string, number>;

const ORDER_COUNT = 300;
const MAX_AGE_DAYS = 44;
const JOURNAL_RETENTION_DAYS = 3;
const FIRST_ORDER_ID = 310_000_001;
const FIRST_PACKAGE_ID = 5_000_000;
const FIRST_PRODUCT_ID = 700_001;
const FIRST_LOG_ID = 9001;
const FIRST_RETURN_ID = 1001;
const RETURN_COUNT = 8;
const MAX_PACKAGES_PER_ORDER = 3;
const MULTI_PACKAGE_RATIO = 0.1;
const UNSHIPPED_ORDER_RATIO = 0.1;
const PACKED_IN_MODULE_RATIO = 0.85;
const REPLACED_PACKAGE_RATIO = 0.05;
const MIN_DAYS_DELIVERED_BEFORE_RETURN = 4;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86_400;
const MILLISECONDS_PER_SECOND = 1000;
const WMS_EXTRA_FIELD_ID = '77709';
const ORDER_SOURCE = 'shop';
const ORDER_SOURCE_COUNT = 3;
const UNSHIPPED_STATUS_ID = 100_001;
const RETURN_STATUS_ID = 1;
const RETURN_NUMBER_PREFIX = '600000';
const PACKING_STARTED_ACTION_TYPE = 10;
const PACKING_FINISHED_ACTION_TYPE = 11;
const PACKAGE_CREATED_LOG_TYPE = 9;
const PACKAGE_DELETED_LOG_TYPE = 10;
const TRACKING_STATUS_CHAIN = [1, 2, 3, 5];
const DELIVERED_TRACKING_STATUS = 5;
const PACKER_NAMES = ['Ola P.', 'Kuba M.', 'Zosia T.'];
const PAYMENT_METHODS = ['Przelew online', 'Płatność kartą', 'Pobranie'];

const shippedStatusNames = [
	'Wysłane - Paczkomaty',
	'Wysłane - InPost Kurier',
	'Wysłane - DPD',
	'Wysłane - DHL',
	'Wysłane - Poczta',
	'Wysłane - Orlen',
];

const shippedStatusIdByCourierCode: NumberByCourierCode = {
	paczkomaty: shopMatchingConfigByProfile.demo.shippingStatusIds[0],
	inpostkurier: shopMatchingConfigByProfile.demo.shippingStatusIds[1],
	dpd: shopMatchingConfigByProfile.demo.shippingStatusIds[2],
	dhl: shopMatchingConfigByProfile.demo.shippingStatusIds[3],
};

const deliveryMethodByCourierCode: StringByCourierCode = {
	paczkomaty: 'InPost Paczkomaty',
	inpostkurier: 'InPost Kurier',
	dpd: 'DPD Kurier',
	dhl: 'DHL Kurier',
};

/**
 * Buduje deterministyczny magazyn danych demo: ten sam `seed` i `now` dają identyczny wynik.
 *
 * @remarks Daty liczone są względem `now` (ostatnie 44 dni). Część zamówień jest jeszcze niewysłana
 * (bez paczek), dziennik paczek obejmuje tylko 3 ostatnie dni jak w BaseLinkerze, a zwroty dotyczą
 * dostarczonych paczek. Dane są fikcyjne, a numery telefonu i kod pocztowy sklepu nie występują u klientów.
 */
function createDemoStore({ seed, now }: DemoStoreRequest): DemoStore {
	const random = createRandom(seed);
	const nowSeconds = Math.floor(now.getTime() / MILLISECONDS_PER_SECOND);
	const catalog = createCatalog(random);
	const usedPackageNumbers = new Set<string>();
	const bundles = createConfirmationTimes(random, nowSeconds).map(
		(confirmedAt, orderIndex) =>
			createOrderBundle({
				orderIndex,
				confirmedAt,
				random,
				catalog,
				nowSeconds,
				usedPackageNumbers,
			}),
	);

	return {
		orders: bundles.map(({ order }) => order),
		orderById: new Map(bundles.map(({ order }) => [order.order_id, order])),
		packagesByOrderId: new Map(
			bundles.map(({ order, packages }) => [order.order_id, packages]),
		),
		statusEventsByPackageId: new Map(
			bundles.flatMap((bundle) => [...bundle.statusEventsByPackageId]),
		),
		pickPackByOrderId: new Map(
			bundles.map(({ order, pickPack }) => [order.order_id, pickPack]),
		),
		journalLogs: createJournalLogs({ bundles, random, nowSeconds }),
		orderReturns: createOrderReturns({ bundles, random, nowSeconds }),
		orderStatuses: createOrderStatuses(),
		productImagesById: Object.fromEntries(
			catalog.map(({ product_id, ean }) => [product_id, { ean, images: {} }]),
		),
	};
}

function createConfirmationTimes(random: Random, nowSeconds: number): number[] {
	return Array.from(
		{ length: ORDER_COUNT },
		() => nowSeconds - Math.floor(random() * MAX_AGE_DAYS * SECONDS_PER_DAY),
	).sort((first, second) => first - second);
}

function createCatalog(random: Random): CatalogProduct[] {
	return PRODUCT_NAMES.map((name, index) => ({
		product_id: String(FIRST_PRODUCT_ID + index),
		name,
		ean: `590${digits(random, 10)}`,
		sku: `DEMO-${String(index + 1).padStart(3, '0')}`,
	}));
}

function createOrderBundle(blueprint: OrderBlueprint): OrderBundle {
	const { orderIndex, confirmedAt, random, catalog, nowSeconds } = blueprint;
	const orderId = FIRST_ORDER_ID + orderIndex;
	const firstFactory = pick(random, packageFactories);
	const labelAt =
		confirmedAt +
		SECONDS_PER_HOUR +
		Math.floor(random() * 5 * SECONDS_PER_HOUR);
	const isShipped = labelAt <= nowSeconds && random() >= UNSHIPPED_ORDER_RATIO;
	const { packages, statusEventsByPackageId } = isShipped
		? createPackages({
				orderIndex,
				labelAt,
				firstFactory,
				random,
				nowSeconds,
				usedPackageNumbers: blueprint.usedPackageNumbers,
			})
		: { packages: [], statusEventsByPackageId: new Map() };

	return {
		order: createOrder({
			orderId,
			confirmedAt,
			random,
			catalog,
			firstFactory,
			packages,
		}),
		packages,
		statusEventsByPackageId,
		pickPack:
			isShipped && random() < PACKED_IN_MODULE_RATIO
				? createPickPack({ random, confirmedAt })
				: [],
		labelAt,
	};
}

function createOrder({
	orderId,
	confirmedAt,
	random,
	catalog,
	firstFactory,
	packages,
}: OrderRequest): DemoOrder {
	const fullName = `${pick(random, FIRST_NAMES)} ${pick(random, LAST_NAMES)}`;
	const city = pick(random, CITIES);
	const postcode = createPostcode(random);
	const lastPackage = packages.at(-1);
	const isShipped = lastPackage !== undefined;
	const courierCode = firstFactory.courierCode;
	const isParcelLocker = courierCode === 'paczkomaty';
	const userLogin = `klient${digits(random, 6)}`;
	const startIndex = Math.floor(random() * catalog.length);
	const itemCount = 1 + Math.floor(random() * 3);

	return {
		order_id: orderId,
		external_order_id: createExternalOrderId(random),
		order_source: ORDER_SOURCE,
		order_source_id: 1 + Math.floor(random() * ORDER_SOURCE_COUNT),
		order_status_id: isShipped
			? (shippedStatusIdByCourierCode[courierCode] ??
				shopMatchingConfigByProfile.demo.shippingStatusIds[0])
			: UNSHIPPED_STATUS_ID,
		date_add: confirmedAt - Math.floor(random() * 2 * SECONDS_PER_HOUR),
		date_confirmed: confirmedAt,
		phone: createPhone(random),
		delivery_fullname: fullName,
		invoice_fullname: fullName,
		delivery_postcode: postcode,
		delivery_city: city,
		delivery_package_module: lastPackage?.courier_code ?? '',
		delivery_package_nr: lastPackage?.courier_package_nr ?? '',
		extra_field_1: isShipped ? `ZK ${digits(random, 5)}/26` : '',
		custom_extra_fields: isShipped
			? { [WMS_EXTRA_FIELD_ID]: `WMS-${digits(random, 6)}` }
			: {},
		products: Array.from({ length: itemCount }, (_, position) => ({
			order_product_id: orderId * 10 + position,
			...catalog[(startIndex + position) % catalog.length],
			quantity: 1 + Math.floor(random() * 3),
		})),
		user_login: userLogin,
		email: `${userLogin}@example.com`,
		delivery_method: deliveryMethodByCourierCode[courierCode] ?? '',
		delivery_company: '',
		delivery_address: `ul. Przykładowa ${1 + Math.floor(random() * 99)}`,
		delivery_country_code: 'PL',
		delivery_point_name: isParcelLocker ? `DEMO${digits(random, 3)}M` : '',
		delivery_point_address: isParcelLocker ? 'ul. Testowa 1' : '',
		delivery_point_city: isParcelLocker ? city : '',
		delivery_point_postcode: isParcelLocker ? postcode : '',
		payment_method: pick(random, PAYMENT_METHODS),
	};
}

function createPackages({
	orderIndex,
	labelAt,
	firstFactory,
	random,
	nowSeconds,
	usedPackageNumbers,
}: PackagesRequest): PackagesBundle {
	const packageCount =
		random() < MULTI_PACKAGE_RATIO
			? 2 + Math.floor(random() * (MAX_PACKAGES_PER_ORDER - 1))
			: 1;
	const statusEventsByPackageId = new Map<number, BaseLinkerStatusEvent[]>();
	const packages = Array.from({ length: packageCount }, (_, position) => {
		const factory =
			position === 0 ? firstFactory : pick(random, packageFactories);
		const packageId =
			FIRST_PACKAGE_ID + orderIndex * MAX_PACKAGES_PER_ORDER + position;
		const events = createStatusEvents({
			createdAt: Math.min(labelAt + position * 60, nowSeconds),
			random,
			nowSeconds,
		});
		const lastEvent = events[events.length - 1];

		statusEventsByPackageId.set(packageId, events);
		return {
			package_id: packageId,
			courier_package_nr: createUniqueNumber(
				random,
				factory,
				usedPackageNumbers,
			),
			courier_inner_number: '',
			courier_code: factory.courierCode,
			package_type: '',
			tracking_status: lastEvent.tracking_status,
			tracking_status_date: lastEvent.tracking_status_date,
			is_return: false,
		};
	});

	return { packages, statusEventsByPackageId };
}

function createStatusEvents({
	createdAt,
	random,
	nowSeconds,
}: StatusEventsRequest): StatusEvents {
	const [firstStatus, ...nextStatuses] = TRACKING_STATUS_CHAIN;
	const events: StatusEvents = [
		{ tracking_status: firstStatus, tracking_status_date: createdAt },
	];
	let eventAt = createdAt;

	for (const status of nextStatuses) {
		eventAt += SECONDS_PER_HOUR * (6 + Math.floor(random() * 30));

		if (eventAt > nowSeconds) {
			break;
		}

		events.push({ tracking_status: status, tracking_status_date: eventAt });
	}

	return events;
}

function createUniqueNumber(
	random: Random,
	factory: PackageFactory,
	usedPackageNumbers: Set<string>,
): string {
	let packageNumber = factory.createNumber(random);

	while (usedPackageNumbers.has(packageNumber)) {
		packageNumber = factory.createNumber(random);
	}

	usedPackageNumbers.add(packageNumber);
	return packageNumber;
}

function createPickPack({
	random,
	confirmedAt,
}: PickPackRequest): BaseLinkerPickPackEntry[] {
	const packerName = pick(random, PACKER_NAMES);
	const startedAt = confirmedAt + 300 + Math.floor(random() * 1200);
	const finishedAt = startedAt + 120 + Math.floor(random() * 900);

	return [
		{
			action_type: PACKING_STARTED_ACTION_TYPE,
			profile_id: packerName,
			entry_date: startedAt,
		},
		{
			action_type: PACKING_FINISHED_ACTION_TYPE,
			profile_id: packerName,
			entry_date: finishedAt,
		},
	];
}

function createJournalLogs({
	bundles,
	random,
	nowSeconds,
}: DerivedRequest): DemoJournalLog[] {
	const retentionStart = nowSeconds - JOURNAL_RETENTION_DAYS * SECONDS_PER_DAY;

	return bundles
		.filter(
			({ labelAt, packages }) =>
				packages.length > 0 && labelAt >= retentionStart,
		)
		.flatMap(({ order, labelAt }) => {
			const createdLog = {
				log_type: PACKAGE_CREATED_LOG_TYPE,
				order_id: order.order_id,
				log_date: labelAt,
			};

			return random() < REPLACED_PACKAGE_RATIO
				? [
						{
							...createdLog,
							log_type: PACKAGE_DELETED_LOG_TYPE,
							log_date: labelAt - 300,
						},
						createdLog,
					]
				: [createdLog];
		})
		.sort((first, second) => first.log_date - second.log_date)
		.map((log, index) => ({ ...log, log_id: FIRST_LOG_ID + index }));
}

function createOrderReturns({
	bundles,
	random,
	nowSeconds,
}: DerivedRequest): BaseLinkerOrderReturn[] {
	const latestDeliveryAt =
		nowSeconds - MIN_DAYS_DELIVERED_BEFORE_RETURN * SECONDS_PER_DAY;
	const candidates = bundles.filter((bundle) =>
		isDeliveredBefore(bundle, latestDeliveryAt),
	);
	const step = Math.max(1, Math.floor(candidates.length / RETURN_COUNT));

	return candidates
		.filter((_, index) => index % step === 0)
		.slice(0, RETURN_COUNT)
		.map((bundle) => createOrderReturn({ bundle, random, nowSeconds }))
		.sort((first, second) => first.date_add - second.date_add)
		.map((orderReturn, index) => ({
			...orderReturn,
			return_id: FIRST_RETURN_ID + index,
			reference_number: `ZW/${String(index + 1).padStart(4, '0')}/26`,
		}));
}

function isDeliveredBefore(bundle: OrderBundle, timestamp: number): boolean {
	return (
		bundle.packages.length > 0 &&
		bundle.packages.every(
			({ tracking_status, tracking_status_date }) =>
				tracking_status === DELIVERED_TRACKING_STATUS &&
				tracking_status_date <= timestamp,
		)
	);
}

function createOrderReturn({
	bundle,
	random,
	nowSeconds,
}: ReturnRequest): UnsavedOrderReturn {
	const { order, packages } = bundle;
	const deliveredAt = Math.max(
		...packages.map(({ tracking_status_date }) => tracking_status_date),
	);
	const dateAdd = Math.min(
		nowSeconds,
		deliveredAt + SECONDS_PER_DAY * (1 + Math.floor(random() * 3)),
	);

	return {
		order_id: order.order_id,
		order_return_source: ORDER_SOURCE,
		status_id: RETURN_STATUS_ID,
		date_add: dateAdd,
		delivery_fullname: order.delivery_fullname,
		delivery_postcode: order.delivery_postcode,
		delivery_package_module: 'paczkomaty',
		delivery_package_nr: `${RETURN_NUMBER_PREFIX}${digits(random, 18)}`,
		products: order.products.slice(0, 1).map(({ name, sku, ean }) => ({
			name,
			sku,
			ean,
			quantity: 1,
		})),
	};
}

function createOrderStatuses(): BaseLinkerOrderStatus[] {
	return [
		{ id: UNSHIPPED_STATUS_ID, name: 'Nowe zamówienia' },
		...shopMatchingConfigByProfile.demo.shippingStatusIds.map((id, index) => ({
			id,
			name: shippedStatusNames[index] ?? `Wysłane ${index + 1}`,
		})),
	];
}

function createPhone(random: Random): string {
	const phone = `${5 + Math.floor(random() * 4)}${digits(random, 8)}`;

	return phone.endsWith(shopMatchingConfigByProfile.demo.phoneSuffix)
		? createPhone(random)
		: phone;
}

const excludedPostcodes = [
	shopMatchingConfigByProfile.demo.postcode,
	...shopMatchingConfigByProfile.demo.intermediaryPostcodes,
];

function createPostcode(random: Random): string {
	const postcode = digits(random, 5);

	return excludedPostcodes.includes(postcode)
		? createPostcode(random)
		: `${postcode.slice(0, 2)}-${postcode.slice(2)}`;
}

export {
	createDemoStore,
	type DemoJournalLog,
	type DemoOrder,
	type DemoPackage,
	type DemoStore,
	type DemoStoreRequest,
};
