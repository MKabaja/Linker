import 'server-only';
import type {
	ImageUrlByItemId,
	ProductImageRecord,
} from '@/features/returns/model/returns/product-images.types';
import type { ReturnRecord } from '@/features/returns/model/returns/returns.types';
import {
	type MatchableReturnItem,
	mapProductImageRecords,
	matchReturnItemProductIds,
} from '@/features/returns/server/mappers/products/product-image.mapper';
import { findIndexedOrderItems } from '@/features/returns/server/repositories/order-index.repository';
import {
	findProductImages,
	saveProductImages,
} from '@/features/returns/server/repositories/product-images.repository';
import { fetchBaseLinkerProductImages } from '@/features/returns/server/sources/baselinker/baselinker.client';
import { getBaseLinkerConfig } from '@/features/returns/server/sources/baselinker/baselinker.config';
import { selectStaleProductIds } from '@/features/returns/utils/returns/product-image-freshness';
import { selectReturnedItems } from '@/features/returns/utils/returns/returned-items';

type ReturnItemImagesQuery = {
	orderId: number;
	items: MatchableReturnItem[];
};

type ProductIdByItemId = Map<number, number>;

/**
 * Zwraca adresy zdjęć produktów pozycji zwrotu (po id pozycji) z cache w bazie.
 *
 * @remarks
 * Brakujące lub starsze niż 30 dni wpisy pobiera jednym wywołaniem `getInventoryProductsData` z katalogu `BASELINKER_INVENTORY_ID`. Nie rzuca: błąd bazy lub BaseLinkera daje to, co jest w cache (albo `{}`). Pozycje bez zdjęcia lub bez `product_id` w indeksie zamówienia nie występują w wyniku.
 */
function getReturnItemImageUrls(
	query: ReturnItemImagesQuery,
): Promise<ImageUrlByItemId> {
	return resolveImageUrlsSafely([query]);
}

/**
 * Zwraca adresy zdjęć pozycji, które faktycznie wróciły, dla całej listy zwrotów (po id pozycji).
 *
 * @remarks
 * Stała liczba zapytań niezależnie od długości listy: jedno o pozycje zamówień, jedno o cache zdjęć i najwyżej jedno wywołanie BaseLinkera. Błędy jak w {@link getReturnItemImageUrls}.
 */
function getReturnedItemImageUrls(
	returns: ReturnRecord[],
): Promise<ImageUrlByItemId> {
	return resolveImageUrlsSafely(
		returns.map(({ orderId, items }) => ({
			orderId,
			items: selectReturnedItems(items),
		})),
	);
}

async function resolveImageUrlsSafely(
	queries: ReturnItemImagesQuery[],
): Promise<ImageUrlByItemId> {
	try {
		return await resolveImageUrls(queries);
	} catch (error) {
		console.error(
			'Nie udało się ustalić zdjęć produktów zwrotu.',
			error instanceof Error ? error.message : 'nieznany błąd',
		);

		return {};
	}
}

async function resolveImageUrls(
	queries: ReturnItemImagesQuery[],
): Promise<ImageUrlByItemId> {
	const productIdByItemId = await matchProductIds(queries);
	const productIds = [...new Set(productIdByItemId.values())];

	if (productIds.length === 0) {
		return {};
	}

	const cachedRecords = await findProductImages(productIds);
	const staleProductIds = selectStaleProductIds({
		productIds,
		records: cachedRecords,
		now: new Date(),
	});
	const records = await refreshProductImages(staleProductIds, cachedRecords);
	const imageUrlByProductId = new Map(
		records.map(({ productId, imageUrl }) => [productId, imageUrl]),
	);
	const imageUrlByItemId: ImageUrlByItemId = {};

	for (const [itemId, productId] of productIdByItemId) {
		const imageUrl = imageUrlByProductId.get(productId);

		if (imageUrl) {
			imageUrlByItemId[itemId] = imageUrl;
		}
	}

	return imageUrlByItemId;
}

async function matchProductIds(
	queries: ReturnItemImagesQuery[],
): Promise<ProductIdByItemId> {
	const queriesWithItems = queries.filter(({ items }) => items.length > 0);
	const itemsByOrderId = await findIndexedOrderItems([
		...new Set(queriesWithItems.map(({ orderId }) => orderId)),
	]);
	const productIdByItemId: ProductIdByItemId = new Map();

	for (const { orderId, items } of queriesWithItems) {
		const indexedItems = itemsByOrderId.get(orderId) ?? [];

		for (const [itemId, productId] of matchReturnItemProductIds(
			items,
			indexedItems,
		)) {
			productIdByItemId.set(itemId, productId);
		}
	}

	return productIdByItemId;
}

async function refreshProductImages(
	staleProductIds: number[],
	cachedRecords: ProductImageRecord[],
): Promise<ProductImageRecord[]> {
	if (staleProductIds.length === 0) {
		return cachedRecords;
	}

	const result = await fetchBaseLinkerProductImages({
		inventoryId: getBaseLinkerConfig().inventoryId,
		productIds: staleProductIds,
	});

	if (result.status !== 'ok') {
		return cachedRecords;
	}

	const freshRecords = mapProductImageRecords({
		productIds: staleProductIds,
		imagesById: result.data,
		syncedAt: new Date(),
	});

	await saveProductImages(freshRecords);

	return [...cachedRecords, ...freshRecords];
}

export { getReturnedItemImageUrls, getReturnItemImageUrls };
