import 'server-only';
import { createLabelSpecs } from '@/features/demo/server/sources/demo-label-specs';
import {
	createDemoStore,
	type DemoStore,
} from '@/features/demo/server/sources/demo-store';
import { STORE_SEED } from '@/features/demo/server/sources/demo-store-seed';
import type { ScannerMatchedBy } from '@/features/returns/model/returns/return-origin.constants';

type DemoReturnPlan = {
	orderId: number;
	matchedBy: ScannerMatchedBy;
	scannedLabel: string | null;
	receivedAt: Date;
};

type ReturnCandidate = { orderId: number; packageNumber: string };

const DAYS_AGO_BY_POSITION = [0, 0, 0, 1, 1, 2, 3, 4];
const MATCHED_BY_CYCLE: ScannerMatchedBy[] = [
	'auto',
	'auto',
	'manual-pick',
	'auto',
	'manual-entry',
];
const DELIVERED_TRACKING_STATUS = 5;
const MILLISECONDS_PER_DAY = 86_400_000;
const MILLISECONDS_BETWEEN_RETURNS = 7 * 60_000;

/**
 * Planuje zwroty, które seed zapisuje na koncie demo, żeby lista zwrotów nie była pusta.
 *
 * @remarks Pomija zamówienia z etykiet testowych i ze zwrotów BaseLinkera, więc skanowanie etykiety
 * zawsze tworzy nowy zwrot. Trzy zwroty mają dzisiejszą datę (kilka minut przed `now`), reszta
 * rozkłada się na cztery poprzednie dni.
 */
export function planDemoReturns(now: Date): DemoReturnPlan[] {
	const store = createDemoStore({ seed: STORE_SEED, now });
	const candidates = findReturnCandidates(store);

	return DAYS_AGO_BY_POSITION.flatMap((daysAgo, position) => {
		const candidate = candidates[position];

		if (!candidate) {
			return [];
		}

		const matchedBy = MATCHED_BY_CYCLE[position % MATCHED_BY_CYCLE.length];

		return [
			{
				orderId: candidate.orderId,
				matchedBy,
				scannedLabel: matchedBy === 'auto' ? candidate.packageNumber : null,
				receivedAt: new Date(
					now.getTime() -
						daysAgo * MILLISECONDS_PER_DAY -
						(position + 1) * MILLISECONDS_BETWEEN_RETURNS,
				),
			},
		];
	});
}

function findReturnCandidates(store: DemoStore): ReturnCandidate[] {
	const excludedOrderIds = new Set([
		...createLabelSpecs(store).map(({ orderId }) => orderId),
		...store.orderReturns.map(({ order_id }) => order_id),
	]);

	return [...store.orders].reverse().flatMap(({ order_id }) => {
		const packages = store.packagesByOrderId.get(order_id) ?? [];
		const isDelivered =
			packages.length > 0 &&
			packages.every(
				({ tracking_status }) => tracking_status === DELIVERED_TRACKING_STATUS,
			);

		return isDelivered && !excludedOrderIds.has(order_id)
			? [{ orderId: order_id, packageNumber: packages[0].courier_package_nr }]
			: [];
	});
}
