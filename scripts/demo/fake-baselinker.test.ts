import { describe, expect, it } from 'vitest';
import {
	getCourierPackagesStatusHistoryResponseSchema,
	getInventoryProductsDataResponseSchema,
	getJournalListResponseSchema,
	getOrderCustomersResponseSchema,
	getOrderPackagesResponseSchema,
	getOrderReturnsResponseSchema,
	getOrderStatusListResponseSchema,
	getOrdersResponseSchema,
} from '@/features/returns/server/sources/baselinker.schemas';
import { createDemoStore } from './demo-store';
import { answerBaseLinkerCall } from './fake-baselinker';

const store = createDemoStore({
	seed: 42,
	now: new Date('2026-12-01T12:00:00Z'),
});

function call(method: string, parameters: unknown) {
	return answerBaseLinkerCall(store, { method, parameters });
}

describe('getOrders', () => {
	it('zwraca najwyżej 100 zamówień rosnąco, od date_confirmed włącznie', () => {
		const from = store.orders[100].date_confirmed;
		const answer = getOrdersResponseSchema.parse(
			call('getOrders', {
				date_confirmed_from: from,
				get_unconfirmed_orders: false,
			}),
		);
		const expectedIds = store.orders
			.filter(({ date_confirmed }) => date_confirmed >= from)
			.slice(0, 100)
			.map(({ order_id }) => order_id);

		expect(answer.orders).toHaveLength(100);
		expect(answer.orders.map(({ order_id }) => order_id)).toEqual(expectedIds);
	});

	it('zwraca zamówienie z danymi klienta po order_id, a nieznane jako pustą listę', () => {
		const [order] = store.orders;
		const found = getOrderCustomersResponseSchema.parse(
			call('getOrders', {
				order_id: order.order_id,
				get_unconfirmed_orders: true,
			}),
		);
		const missing = getOrdersResponseSchema.parse(
			call('getOrders', { order_id: 1, get_unconfirmed_orders: true }),
		);

		expect(found.orders).toHaveLength(1);
		expect(found.orders[0].email).toBe(order.email);
		expect(missing.orders).toEqual([]);
	});
});

describe('getJournalList', () => {
	it('zwraca wpisy od last_log_id włącznie i filtruje po logs_types', () => {
		const [, second] = store.journalLogs;
		const fromSecond = getJournalListResponseSchema.parse(
			call('getJournalList', { last_log_id: second.log_id }),
		);
		const createdOnly = getJournalListResponseSchema.parse(
			call('getJournalList', { last_log_id: 1, logs_types: [9] }),
		);

		expect(fromSecond.logs[0].log_id).toBe(second.log_id);
		expect(fromSecond.logs).toHaveLength(store.journalLogs.length - 1);
		expect(createdOnly.logs.every(({ log_type }) => log_type === 9)).toBe(true);
	});
});

describe('getOrderReturns', () => {
	it('filtruje po date_from i id_from', () => {
		const last = store.orderReturns[store.orderReturns.length - 1];
		const byDate = getOrderReturnsResponseSchema.parse(
			call('getOrderReturns', { date_from: last.date_add }),
		);
		const byId = getOrderReturnsResponseSchema.parse(
			call('getOrderReturns', { id_from: last.return_id + 1 }),
		);

		expect(byDate.returns.map(({ return_id }) => return_id)).toContain(
			last.return_id,
		);
		expect(byId.returns).toEqual([]);
	});
});

describe('pozostałe metody', () => {
	it('zwracają SUCCESS i dane zgodne ze schematami aplikacji', () => {
		const shipped = store.orders.find(
			({ order_id }) => store.packagesByOrderId.get(order_id)?.length,
		);
		const packages = store.packagesByOrderId.get(shipped?.order_id ?? 0) ?? [];
		const productIds = Object.keys(store.productImagesById).map(Number);
		const packageIds = packages.map(({ package_id }) => package_id);

		const answers = [
			call('getOrderPackages', { order_id: shipped?.order_id }),
			call('getCourierPackagesStatusHistory', { package_ids: packageIds }),
			call('getOrderStatusList', []),
			call('getInventoryProductsData', {
				inventory_id: 1,
				products: productIds,
			}),
		];

		expect(answers.every(({ status }) => status === 'SUCCESS')).toBe(true);
		expect(
			getOrderPackagesResponseSchema.parse(answers[0]).packages,
		).toHaveLength(packages.length);
		expect(
			Object.keys(
				getCourierPackagesStatusHistoryResponseSchema.parse(answers[1])
					.packages_history,
			),
		).toEqual(packageIds.map(String));
		expect(getOrderStatusListResponseSchema.parse(answers[2]).statuses).toEqual(
			store.orderStatuses,
		);
		expect(
			Object.keys(
				getInventoryProductsDataResponseSchema.parse(answers[3]).products,
			),
		).toHaveLength(productIds.length);
	});
});

describe('błędy', () => {
	it('nieznana metoda daje ERROR_UNKNOWN_METHOD', () => {
		expect(call('setOrderStatus', {})).toMatchObject({
			status: 'ERROR',
			error_code: 'ERROR_UNKNOWN_METHOD',
		});
		expect(call('toString', {})).toMatchObject({
			error_code: 'ERROR_UNKNOWN_METHOD',
		});
	});

	it('zły kształt parametrów daje ERROR_BAD_PARAMETERS', () => {
		expect(call('getOrders', { order_id: 'abc' })).toMatchObject({
			status: 'ERROR',
			error_code: 'ERROR_BAD_PARAMETERS',
		});
		expect(call('getOrderPackages', undefined)).toMatchObject({
			error_code: 'ERROR_BAD_PARAMETERS',
		});
	});
});
