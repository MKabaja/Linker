import 'server-only';
import type { CandidateProduct } from '@/features/returns/model/returns/candidate-products.types';
import { findIndexedOrderEntry } from '@/features/returns/server/repositories/order-index.repository';
import { getReturnItemImageUrls } from '../returns/return-item-images.service';

/**
 * Zwraca pozycje zamówienia z indeksu ze zdjęciami produktów (z cache, brakujące dociąga z BaseLinkera).
 *
 * @remarks Zamówienie spoza indeksu daje pustą listę. Błąd zdjęć nie przerywa: pozycja zostaje bez `imageUrl`.
 */
async function getCandidateProducts(
	orderId: number,
): Promise<CandidateProduct[]> {
	const entry = await findIndexedOrderEntry(orderId);

	if (!entry) {
		return [];
	}

	const imageUrlByPosition = await getReturnItemImageUrls({
		orderId,
		items: entry.items.map(({ position, orderProductId, ean, sku }) => ({
			id: position,
			orderProductId,
			ean,
			sku,
		})),
	});

	return entry.items.map(({ position, name, quantity, ean }) => ({
		position,
		name,
		quantity,
		ean,
		imageUrl: imageUrlByPosition[position],
	}));
}

export { getCandidateProducts };
