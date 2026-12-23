import 'server-only';
import { shopMatchingConfigByProfile } from '@/features/returns/model/scanning/shop-profiles.constants';
import type { BaseLinkerOrderReturn } from '@/features/returns/server/sources/baselinker/baselinker.schemas';
import { createRandom, digits } from '@/shared/lib/random-sequence-generator';
import type { LabelLayout, LabelParty, LabelSpec } from './demo-label-template';
import type { DemoOrder, DemoStore } from './demo-store';

type PoolEntry = { order: DemoOrder; packageNumber: string };

type LabelPlan = {
	count: number;
	matches: (entry: PoolEntry) => boolean;
	buildLabel: (entry: PoolEntry) => LabelSpec;
};

type PhoneMaskStyle = 'tail' | 'edges';

type PhoneMasker = (phone: string) => string;

type PhoneMaskerByStyle = Record<PhoneMaskStyle, PhoneMasker>;

type LabelDraft = {
	order: DemoOrder;
	carrierName: string;
	layout: LabelLayout;
	phoneMaskStyle: PhoneMaskStyle;
	scenario: string;
};

type LabelContent = Partial<
	Pick<
		LabelSpec,
		'mainCode' | 'routingCode' | 'matrixCode' | 'reference' | 'note'
	>
>;

const RETURN_LABEL_COUNT = 3;
const DELIVERED_TRACKING_STATUS = 5;
const INPOST_RETURN_NUMBER_PREFIX = '620999669102333';
const INPOST_RETURN_NUMBER_LENGTH = 24;
const DPD_SERVICE_SUFFIX = '000000';
const DHL_ROUTING_SUFFIX = '+10000000';
const MASKED_PREFIX_LENGTH = 2;
const SHOP_NAME_MASK = 'Sk*** Te***';
const SHOP_STREET = 'ul. Magazynowa 7';
const SHOP_CITY = 'Testowice';
const PHONE_LENGTH = 9;
const PHONE_EDGE_LENGTH = 3;
const PHONE_TAIL_LENGTH = 3;

const shop = shopMatchingConfigByProfile.demo;

const phoneMaskerByStyle: PhoneMaskerByStyle = {
	tail: (phone) =>
		`${'*'.repeat(PHONE_LENGTH - PHONE_TAIL_LENGTH)}${phone.slice(-PHONE_TAIL_LENGTH)}`,
	edges: (phone) =>
		`${phone.slice(0, PHONE_EDGE_LENGTH)}${'*'.repeat(PHONE_LENGTH - 2 * PHONE_EDGE_LENGTH)}${phone.slice(-PHONE_EDGE_LENGTH)}`,
};

const labelPlans: LabelPlan[] = [
	{
		count: 1,
		matches: ({ order }) => order.delivery_package_module === 'paczkomaty',
		buildLabel: buildLockerLabel,
	},
	{
		count: 1,
		matches: ({ order }) => order.delivery_package_module === 'paczkomaty',
		buildLabel: buildReturnToSenderLabel,
	},
	{
		count: 2,
		matches: ({ order }) => order.delivery_package_module === 'dpd',
		buildLabel: buildDpdLabel,
	},
	{
		count: 1,
		matches: ({ order, packageNumber }) =>
			order.delivery_package_module === 'dhl' && packageNumber.startsWith('3'),
		buildLabel: buildDhlLabel,
	},
	{
		count: 1,
		matches: ({ order, packageNumber }) =>
			order.delivery_package_module === 'dhl' && packageNumber.startsWith('J'),
		buildLabel: buildDhlLabel,
	},
	{
		count: 1,
		matches: ({ order }) => order.delivery_package_module === 'inpostkurier',
		buildLabel: buildInpostCourierLabel,
	},
	{
		count: 1,
		matches: ({ order }) => order.delivery_package_module === 'inpostkurier',
		buildLabel: buildReturnToSenderLabel,
	},
	{
		count: 1,
		matches: ({ order }) => order.delivery_package_module === 'paczkomaty',
		buildLabel: buildTextOnlyLabel,
	},
];

/**
 * Wybiera zamówienia z magazynu atrapy i buduje z nich specyfikacje etykiet zwrotów.
 *
 * @remarks Numery paczek, telefony i imiona nie zależą od `now` (magazyn liczy daty względem niego),
 * więc wydrukowane etykiety zostają ważne po każdym restarcie atrapy.
 */
function createLabelSpecs(store: DemoStore): LabelSpec[] {
	const returnLabels = store.orderReturns
		.slice(-RETURN_LABEL_COUNT)
		.flatMap((orderReturn) => {
			const order = store.orderById.get(orderReturn.order_id);
			return order ? [buildReturnNumberLabel(order, orderReturn)] : [];
		});
	const pool = createPool(store);
	const takenOrderIds = new Set<number>();
	const courierLabels = labelPlans.flatMap(({ count, matches, buildLabel }) => {
		const picked = pool
			.filter(({ order }) => !takenOrderIds.has(order.order_id))
			.filter(matches)
			.slice(0, count);

		for (const { order } of picked) {
			takenOrderIds.add(order.order_id);
		}

		return picked.map(buildLabel);
	});

	return [...returnLabels, ...courierLabels];
}

function createPool(store: DemoStore): PoolEntry[] {
	const returnedOrderIds = new Set(
		store.orderReturns.map(({ order_id }) => order_id),
	);

	return [...store.orders].reverse().flatMap((order) => {
		const [onlyPackage, ...otherPackages] =
			store.packagesByOrderId.get(order.order_id) ?? [];
		const isUsable =
			onlyPackage !== undefined &&
			otherPackages.length === 0 &&
			onlyPackage.tracking_status === DELIVERED_TRACKING_STATUS &&
			!returnedOrderIds.has(order.order_id);

		return isUsable
			? [{ order, packageNumber: onlyPackage.courier_package_nr }]
			: [];
	});
}

function buildReturnNumberLabel(
	order: DemoOrder,
	orderReturn: BaseLinkerOrderReturn,
): LabelSpec {
	const returnNumber = orderReturn.delivery_package_nr;

	return buildLabel(
		{
			order,
			carrierName: 'Paczkomat',
			layout: 'inpost',
			phoneMaskStyle: 'tail',
			scenario: `numer zwrotu ${orderReturn.reference_number} w kodzie kreskowym (Code128 i DataMatrix)`,
		},
		{
			mainCode: {
				barcode: { kind: 'code128', value: returnNumber },
				caption: returnNumber,
			},
			matrixCode: { kind: 'datamatrix', value: returnNumber },
		},
	);
}

function buildLockerLabel({ order, packageNumber }: PoolEntry): LabelSpec {
	return buildLabel(
		{
			order,
			carrierName: 'Paczkomat',
			layout: 'inpost',
			phoneMaskStyle: 'tail',
			scenario: 'numer paczki w kodzie kreskowym (Code128 i DataMatrix)',
		},
		{
			mainCode: {
				barcode: { kind: 'code128', value: packageNumber },
				caption: packageNumber,
			},
			matrixCode: { kind: 'datamatrix', value: packageNumber },
		},
	);
}

function buildInpostCourierLabel({
	order,
	packageNumber,
}: PoolEntry): LabelSpec {
	return buildLabel(
		{
			order,
			carrierName: 'Kurier C',
			layout: 'inpost',
			phoneMaskStyle: 'tail',
			scenario:
				'numer paczki kuriera w kodzie kreskowym (Code128 i DataMatrix)',
		},
		{
			mainCode: {
				barcode: { kind: 'code128', value: packageNumber },
				caption: packageNumber,
			},
			matrixCode: { kind: 'datamatrix', value: packageNumber },
		},
	);
}

function buildReturnToSenderLabel({
	order,
	packageNumber,
}: PoolEntry): LabelSpec {
	const returnNumber = createInpostReturnNumber(order.order_id);

	return buildLabel(
		{
			order,
			carrierName: 'Paczkomat',
			layout: 'inpost',
			phoneMaskStyle: 'tail',
			scenario:
				'zwrot do nadawcy: kod to numer zwrotny, a numer paczki jest tylko w uwagach (OCR)',
		},
		{
			mainCode: {
				barcode: { kind: 'code128', value: returnNumber },
				caption: returnNumber,
			},
			matrixCode: { kind: 'datamatrix', value: returnNumber },
			note: `ZWROT DO NADAWCY DO Paczki: ${packageNumber}`,
		},
	);
}

function buildDpdLabel({ order, packageNumber }: PoolEntry): LabelSpec {
	const fullCode = `%00${shop.postcode}${packageNumber}${DPD_SERVICE_SUFFIX}`;
	const isReferenced = order.order_id % 2 === 0;

	return buildLabel(
		{
			order,
			carrierName: 'Kurier A',
			layout: 'dpd',
			phoneMaskStyle: 'tail',
			scenario: isReferenced
				? 'pełny kod przewoźnika (Code128 i Aztec) z numerem paczki w środku oraz numer zamówienia w polu Reference'
				: 'pełny kod przewoźnika (Code128 i Aztec) z numerem paczki w środku',
		},
		{
			mainCode: {
				barcode: { kind: 'code128', value: fullCode },
				caption: packageNumber,
			},
			matrixCode: { kind: 'azteccode', value: fullCode },
			reference: isReferenced ? `Reference 1: ${order.order_id}` : null,
		},
	);
}

function buildDhlLabel({ order, packageNumber }: PoolEntry): LabelSpec {
	const routing = `2LPL${shop.postcode}${DHL_ROUTING_SUFFIX}`;
	const isNumeric = packageNumber.startsWith('3');

	return buildLabel(
		{
			order,
			carrierName: 'Kurier B',
			layout: 'dhl',
			phoneMaskStyle: 'tail',
			scenario: isNumeric
				? 'numer paczki w Code39 oraz kod trasy ze sklepem (ma zostać pominięty)'
				: 'numer paczki w Code128 oraz kod trasy ze sklepem (ma zostać pominięty)',
		},
		{
			mainCode: {
				barcode: {
					kind: isNumeric ? 'code39' : 'code128',
					value: packageNumber,
				},
				caption: packageNumber,
			},
			routingCode: {
				barcode: { kind: 'code128', value: routing },
				caption: `(2L)PL${shop.postcode}${DHL_ROUTING_SUFFIX}`,
			},
		},
	);
}

function buildTextOnlyLabel({ order }: PoolEntry): LabelSpec {
	return buildLabel(
		{
			order,
			carrierName: 'Paczkomat',
			layout: 'inpost',
			phoneMaskStyle: 'edges',
			scenario:
				'bez czytelnego kodu: tylko zamaskowane imię, kod pocztowy i telefon (OCR)',
		},
		{},
	);
}

function buildLabel(
	{ order, carrierName, layout, phoneMaskStyle, scenario }: LabelDraft,
	content: LabelContent,
): LabelSpec {
	return {
		carrierName,
		layout,
		mainCode: null,
		routingCode: null,
		matrixCode: null,
		reference: null,
		note: null,
		...content,
		sender: buildSender(order, phoneMaskStyle),
		receiver: buildReceiver(),
		orderId: order.order_id,
		scenario,
	};
}

function buildSender(
	order: DemoOrder,
	phoneMaskStyle: PhoneMaskStyle,
): LabelParty {
	return {
		title: 'Nadawca',
		lines: [
			maskFullName(order.delivery_fullname),
			`${order.delivery_postcode} ${order.delivery_city}`,
			`tel. ${phoneMaskerByStyle[phoneMaskStyle](order.phone)}`,
		],
	};
}

function buildReceiver(): LabelParty {
	return {
		title: 'Odbiorca',
		lines: [
			SHOP_NAME_MASK,
			SHOP_STREET,
			`${formatPostcode(shop.postcode)} ${SHOP_CITY}`,
			`tel. *****${shop.phoneSuffix}`,
		],
	};
}

function maskFullName(fullName: string): string {
	return fullName
		.split(' ')
		.map((word) => `${word.slice(0, MASKED_PREFIX_LENGTH)}***`)
		.join(' ');
}

function formatPostcode(postcode: string): string {
	return `${postcode.slice(0, 2)}-${postcode.slice(2)}`;
}

function createInpostReturnNumber(orderId: number): string {
	const random = createRandom(orderId);
	const missingLength =
		INPOST_RETURN_NUMBER_LENGTH - INPOST_RETURN_NUMBER_PREFIX.length;

	return `${INPOST_RETURN_NUMBER_PREFIX}${digits(random, missingLength)}`;
}

export { createLabelSpecs };
