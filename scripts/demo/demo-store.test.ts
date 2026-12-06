import { describe, expect, it } from 'vitest';
import { shopMatchingConfigByProfile } from '@/features/returns/model/shop-profiles.constants';
import { mapBaseLinkerOrder } from '@/features/returns/server/mappers/baselinker-order.mapper';
import {
	getCourierPackagesStatusHistoryResponseSchema,
	getInventoryProductsDataResponseSchema,
	getJournalListResponseSchema,
	getOrderCustomersResponseSchema,
	getOrderPackagesResponseSchema,
	getOrderPickPackHistoryResponseSchema,
	getOrderReturnsResponseSchema,
	getOrderShipmentsResponseSchema,
	getOrderStatusListResponseSchema,
	getOrdersResponseSchema,
} from '@/features/returns/server/sources/baselinker.schemas';
import {
	isShopPhone,
	isShopText,
} from '@/features/returns/utils/shop-exclusions';
import { createDemoStore } from './demo-store';

const SEED = 42;
const NOW = new Date('2026-12-01T12:00:00Z');

function createStore() {
	return createDemoStore({ seed: SEED, now: NOW });
}

describe('createDemoStore', () => {
	it('jest deterministyczny dla tego samego ziarna i czasu', () => {
		expect(createStore()).toEqual(createStore());
	});

	it('daje inne dane dla innego ziarna', () => {
		const other = createDemoStore({ seed: SEED + 1, now: NOW });

		expect(other.orders).not.toEqual(createStore().orders);
	});

	it('nie rzuca i ma spójne paczki dla wielu par ziarna i czasu', () => {
		const baseSeconds = NOW.getTime() / 1000;

		for (let seed = 1; seed <= 40; seed++) {
			const now = new Date((baseSeconds + seed * 997) * 1000);
			const store = createDemoStore({ seed, now });

			for (const packages of store.packagesByOrderId.values()) {
				for (const { package_id, tracking_status_date } of packages) {
					const events = store.statusEventsByPackageId.get(package_id);

					expect(events?.length).toBeGreaterThan(0);
					expect(tracking_status_date).toBeLessThanOrEqual(
						now.getTime() / 1000,
					);
				}
			}
		}
	});

	describe('kontrakt z odpowiedziami BaseLinkera', () => {
		const store = createStore();
		const [order] = store.orders;

		it('getOrders', () => {
			const parsed = getOrdersResponseSchema.parse({ orders: store.orders });

			expect(parsed.orders).toHaveLength(store.orders.length);
			expect(parsed.orders[0].products.length).toBeGreaterThan(0);
		});

		it('getOrders z order_id (dane klienta)', () => {
			const parsed = getOrderCustomersResponseSchema.parse({
				orders: [order],
			});

			expect(parsed.orders[0].delivery_fullname).toBe(order.delivery_fullname);
			expect(parsed.orders[0].email).not.toBe('');
		});

		it('getOrderPackages (paczki i przesyłki)', () => {
			const shipped = [...store.packagesByOrderId.values()].find(
				(packages) => packages.length > 0,
			);

			expect(shipped).toBeDefined();
			expect(
				getOrderPackagesResponseSchema.parse({ packages: shipped }).packages,
			).toHaveLength(shipped?.length ?? 0);
			expect(
				getOrderShipmentsResponseSchema.parse({ packages: shipped }).packages,
			).toHaveLength(shipped?.length ?? 0);
		});

		it('getCourierPackagesStatusHistory', () => {
			const packagesHistory = Object.fromEntries(store.statusEventsByPackageId);
			const parsed = getCourierPackagesStatusHistoryResponseSchema.parse({
				packages_history: packagesHistory,
			});

			expect(Object.keys(parsed.packages_history)).toHaveLength(
				store.statusEventsByPackageId.size,
			);
		});

		it('getOrderPickPackHistory', () => {
			const history = [...store.pickPackByOrderId.values()].find(
				(entries) => entries.length > 0,
			);
			const parsed = getOrderPickPackHistoryResponseSchema.parse({ history });

			expect(parsed.history.length).toBeGreaterThan(0);
		});

		it('getJournalList', () => {
			const parsed = getJournalListResponseSchema.parse({
				logs: store.journalLogs,
			});

			expect(parsed.logs.length).toBeGreaterThan(0);
		});

		it('getOrderReturns', () => {
			const parsed = getOrderReturnsResponseSchema.parse({
				returns: store.orderReturns,
			});

			expect(parsed.returns.length).toBeGreaterThan(0);
		});

		it('getOrderStatusList', () => {
			const parsed = getOrderStatusListResponseSchema.parse({
				statuses: store.orderStatuses,
			});

			expect(parsed.statuses.length).toBeGreaterThan(0);
		});

		it('getInventoryProductsData', () => {
			const parsed = getInventoryProductsDataResponseSchema.parse({
				products: store.productImagesById,
			});

			expect(Object.keys(parsed.products)).toHaveLength(
				Object.keys(store.productImagesById).length,
			);
		});
	});

	describe('spójność danych', () => {
		const store = createStore();
		const shippedOrders = store.orders.filter(
			({ order_id }) => store.packagesByOrderId.get(order_id)?.length,
		);

		it('ostatnia paczka zamówienia to delivery_package_nr, a numery paczek są unikalne', () => {
			const numbers = [...store.packagesByOrderId.values()]
				.flat()
				.map(({ courier_package_nr }) => courier_package_nr);

			expect(shippedOrders.length).toBeGreaterThan(0);
			for (const order of shippedOrders) {
				const packageNumbers = (
					store.packagesByOrderId.get(order.order_id) ?? []
				).map(({ courier_package_nr }) => courier_package_nr);

				expect(packageNumbers).toContain(order.delivery_package_nr);
			}
			expect(new Set(numbers).size).toBe(numbers.length);
		});

		it('zamówienia są posortowane po potwierdzeniu, mieszczą się w oknie i mają rosnące id', () => {
			const nowSeconds = NOW.getTime() / 1000;
			const confirmations = store.orders.map(
				({ date_confirmed }) => date_confirmed,
			);

			expect(confirmations).toEqual([...confirmations].sort((a, b) => a - b));
			expect(Math.max(...confirmations)).toBeLessThanOrEqual(nowSeconds);
			expect(nowSeconds - Math.min(...confirmations)).toBeLessThanOrEqual(
				44 * 86_400,
			);
			expect(store.orders.map(({ order_id }) => order_id)).toEqual(
				[...store.orders.map(({ order_id }) => order_id)].sort((a, b) => a - b),
			);
		});

		it('mapper indeksu odczytuje numer WAPRO, kod WMS i status wysyłki', () => {
			const parsed = getOrdersResponseSchema.parse({ orders: shippedOrders });
			const { shippingStatusIds } = shopMatchingConfigByProfile.demo;

			for (const order of parsed.orders) {
				const { order: indexed } = mapBaseLinkerOrder(order);

				expect(indexed.waproOrderNumber).not.toBe('');
				expect(indexed.wmsCode).not.toBe('');
				expect(shippingStatusIds).toContain(indexed.statusId);
			}
		});

		it('statusy zamówień obejmują statusy użyte w zamówieniach', () => {
			const knownIds = new Set(store.orderStatuses.map(({ id }) => id));

			expect(
				store.orders.every(({ order_status_id }) =>
					knownIds.has(order_status_id),
				),
			).toBe(true);
		});

		it('dziennik ma rosnące log_id i obejmuje tylko 3 ostatnie dni', () => {
			const ids = store.journalLogs.map(({ log_id }) => log_id);
			const oldestAllowed = NOW.getTime() / 1000 - 3 * 86_400 - 300;

			expect(ids).toEqual([...ids].sort((a, b) => a - b));
			expect(
				store.journalLogs.every(({ log_date }) => log_date >= oldestAllowed),
			).toBe(true);
		});

		it('zwroty dotyczą istniejących zamówień i nie mają daty z przyszłości', () => {
			for (const orderReturn of store.orderReturns) {
				expect(store.orderById.has(orderReturn.order_id)).toBe(true);
				expect(orderReturn.date_add).toBeLessThanOrEqual(NOW.getTime() / 1000);
				expect(orderReturn.delivery_package_nr).not.toBe('');
			}
		});

		it('dane klientów nie zawierają telefonu ani kodu pocztowego sklepu', () => {
			const { phoneSuffix, postcode } = shopMatchingConfigByProfile.demo;

			expect(
				store.orders.some(
					(order) =>
						order.phone.endsWith(phoneSuffix) ||
						order.delivery_postcode.replace('-', '') === postcode,
				),
			).toBe(false);
		});
		it('żadne pole klienta z etykiety nie jest uznawane za dane sklepu demo', () => {
			const demoShop = shopMatchingConfigByProfile.demo;

			for (const order of store.orders) {
				const textFields = [
					order.delivery_fullname,
					order.delivery_address,
					order.delivery_city,
					order.delivery_postcode,
					order.delivery_point_name,
					order.delivery_point_address,
					order.delivery_point_city,
					order.delivery_point_postcode,
				];

				for (const text of textFields) {
					expect(isShopText(text, demoShop), text).toBe(false);
				}
				expect(isShopPhone(order.phone, demoShop), order.phone).toBe(false);
			}
		});
	});
});
