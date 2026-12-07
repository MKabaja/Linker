import { useState } from 'react';
import { getCandidateProductsAction } from '@/features/returns/actions';
import type { CandidateProduct } from '@/features/returns/model/returns/candidate-products.types';

type CandidateProductsState =
	| { status: 'loading' }
	| { status: 'loaded'; products: CandidateProduct[] }
	| { status: 'failed' };

type ProductsStateByOrderId = Record<number, CandidateProductsState>;

type CandidateProducts = {
	productsByOrderId: ProductsStateByOrderId;
	loadProducts: (orderId: number) => void;
};

/**
 * Pobiera produkty kandydata przy pierwszym rozwinięciu i pamięta je do końca skanu.
 * Ponowne wywołanie po błędzie próbuje jeszcze raz.
 */
function useCandidateProducts(): CandidateProducts {
	const [productsByOrderId, setProductsByOrderId] =
		useState<ProductsStateByOrderId>({});

	function setState(orderId: number, state: CandidateProductsState) {
		setProductsByOrderId((current) => ({ ...current, [orderId]: state }));
	}

	async function loadProducts(orderId: number) {
		const current = productsByOrderId[orderId];
		if (current && current.status !== 'failed') {
			return;
		}
		setState(orderId, { status: 'loading' });
		try {
			const result = await getCandidateProductsAction({ orderId });
			setState(
				orderId,
				result.status === 'ok'
					? { status: 'loaded', products: result.products }
					: { status: 'failed' },
			);
		} catch {
			setState(orderId, { status: 'failed' });
		}
	}

	return {
		productsByOrderId,
		loadProducts: (orderId) => void loadProducts(orderId),
	};
}

export { type CandidateProductsState, useCandidateProducts };
