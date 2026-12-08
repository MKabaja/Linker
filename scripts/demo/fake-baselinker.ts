import { type ZodType, z } from 'zod';
import type { DemoStore } from '@/features/demo/server/sources/demo-store';

type BaseLinkerCall = { method: string; parameters: unknown };

type BaseLinkerAnswer =
	| ({ status: 'SUCCESS' } & Record<string, unknown>)
	| { status: 'ERROR'; error_code: string; error_message: string };

type MethodAnswer = Record<string, unknown>;

type MethodHandler = (
	store: DemoStore,
	parameters: unknown,
) => BaseLinkerAnswer;

type HandlerByMethod = Record<string, MethodHandler>;

const ORDERS_PAGE_SIZE = 100;
const RETURNS_PAGE_SIZE = 100;
const JOURNAL_PAGE_SIZE = 1000;

const integer = z.number().int();

const ordersParametersSchema = z.union([
	z.object({
		date_confirmed_from: integer,
		get_unconfirmed_orders: z.literal(false),
	}),
	z.object({ order_id: integer, get_unconfirmed_orders: z.literal(true) }),
	z.object({
		filter_external_order_id: z.string(),
		get_unconfirmed_orders: z.literal(true),
	}),
]);

const orderIdParametersSchema = z.object({ order_id: integer });

const packageIdsParametersSchema = z.object({
	package_ids: z.array(integer),
});

const journalParametersSchema = z.object({
	last_log_id: integer.min(0).default(0),
	logs_types: z.array(integer).optional(),
});

const returnsParametersSchema = z.union([
	z.object({ date_from: integer }),
	z.object({ id_from: integer }),
]);

const inventoryParametersSchema = z.object({
	inventory_id: integer,
	products: z.array(integer),
});

const handlerByMethod: HandlerByMethod = {
	getOrders: defineHandler(ordersParametersSchema, answerGetOrders),
	getOrderPackages: defineHandler(orderIdParametersSchema, answerOrderPackages),
	getCourierPackagesStatusHistory: defineHandler(
		packageIdsParametersSchema,
		answerStatusHistory,
	),
	getOrderPickPackHistory: defineHandler(
		orderIdParametersSchema,
		answerPickPackHistory,
	),
	getJournalList: defineHandler(journalParametersSchema, answerJournalList),
	getOrderReturns: defineHandler(returnsParametersSchema, answerOrderReturns),
	getOrderStatusList: defineHandler(z.unknown(), answerOrderStatusList),
	getInventoryProductsData: defineHandler(
		inventoryParametersSchema,
		answerInventoryProducts,
	),
};

/**
 * Odpowiada na wywołanie API BaseLinkera danymi z magazynu demo.
 *
 * @remarks Obsługuje tylko metody używane przez klienta; nieznana metoda daje
 * `ERROR_UNKNOWN_METHOD`, a parametry o złym kształcie `ERROR_BAD_PARAMETERS`.
 * `getJournalList` i `getOrderReturns` (`id_from`) zwracają wpisy od podanego
 * identyfikatora włącznie, jak klient aplikacji.
 */
function answerBaseLinkerCall(
	store: DemoStore,
	{ method, parameters }: BaseLinkerCall,
): BaseLinkerAnswer {
	if (!Object.hasOwn(handlerByMethod, method)) {
		return createError(
			'ERROR_UNKNOWN_METHOD',
			`Nieznana metoda ${method} w atrapie BaseLinkera.`,
		);
	}

	return handlerByMethod[method](store, parameters);
}

function createError(code: string, message: string): BaseLinkerAnswer {
	return { status: 'ERROR', error_code: code, error_message: message };
}

function defineHandler<Parameters>(
	schema: ZodType<Parameters>,
	answer: (store: DemoStore, parameters: Parameters) => MethodAnswer,
): MethodHandler {
	return (store, rawParameters) => {
		const parsedParameters = schema.safeParse(rawParameters);

		return parsedParameters.success
			? { status: 'SUCCESS', ...answer(store, parsedParameters.data) }
			: createError(
					'ERROR_BAD_PARAMETERS',
					'Nieprawidłowe parametry wywołania.',
				);
	};
}

function answerGetOrders(
	store: DemoStore,
	parameters: z.infer<typeof ordersParametersSchema>,
): MethodAnswer {
	if ('date_confirmed_from' in parameters) {
		return {
			orders: store.orders
				.filter(
					({ date_confirmed }) =>
						date_confirmed >= parameters.date_confirmed_from,
				)
				.slice(0, ORDERS_PAGE_SIZE),
		};
	}

	if ('order_id' in parameters) {
		const order = store.orderById.get(parameters.order_id);

		return { orders: order ? [order] : [] };
	}

	return {
		orders: store.orders
			.filter(
				({ external_order_id }) =>
					external_order_id === parameters.filter_external_order_id,
			)
			.slice(0, ORDERS_PAGE_SIZE),
	};
}

function answerOrderPackages(
	store: DemoStore,
	{ order_id }: z.infer<typeof orderIdParametersSchema>,
): MethodAnswer {
	return { packages: store.packagesByOrderId.get(order_id) ?? [] };
}

function answerStatusHistory(
	store: DemoStore,
	{ package_ids }: z.infer<typeof packageIdsParametersSchema>,
): MethodAnswer {
	return {
		packages_history: Object.fromEntries(
			package_ids.flatMap((packageId) => {
				const events = store.statusEventsByPackageId.get(packageId);

				return events ? [[String(packageId), events]] : [];
			}),
		),
	};
}

function answerPickPackHistory(
	store: DemoStore,
	{ order_id }: z.infer<typeof orderIdParametersSchema>,
): MethodAnswer {
	return { history: store.pickPackByOrderId.get(order_id) ?? [] };
}

function answerJournalList(
	store: DemoStore,
	{ last_log_id, logs_types }: z.infer<typeof journalParametersSchema>,
): MethodAnswer {
	return {
		logs: store.journalLogs
			.filter(
				({ log_id, log_type }) =>
					log_id >= last_log_id &&
					(logs_types === undefined || logs_types.includes(log_type)),
			)
			.slice(0, JOURNAL_PAGE_SIZE),
	};
}

function answerOrderReturns(
	store: DemoStore,
	parameters: z.infer<typeof returnsParametersSchema>,
): MethodAnswer {
	const isIncluded =
		'date_from' in parameters
			? ({ date_add }: { date_add: number }) => date_add >= parameters.date_from
			: ({ return_id }: { return_id: number }) =>
					return_id >= parameters.id_from;

	return {
		returns: store.orderReturns.filter(isIncluded).slice(0, RETURNS_PAGE_SIZE),
	};
}

function answerOrderStatusList(store: DemoStore): MethodAnswer {
	return { statuses: store.orderStatuses };
}

function answerInventoryProducts(
	store: DemoStore,
	{ products }: z.infer<typeof inventoryParametersSchema>,
): MethodAnswer {
	return {
		products: Object.fromEntries(
			products.flatMap((productId) => {
				const images = store.productImagesById[String(productId)];

				return images ? [[String(productId), images]] : [];
			}),
		),
	};
}

export { answerBaseLinkerCall, type BaseLinkerAnswer, type BaseLinkerCall };
