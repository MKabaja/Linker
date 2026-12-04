import { ProductThumbnail } from '@/features/products/components/product-thumbnail';
import { Skeleton } from '@/shared/components/skeleton';
import type { CandidateProductsState } from './use-candidate-products';
import { scannerCandidatesSheetStyles } from './scanner-candidates-sheet.styles';

const SKELETON_KEYS = ['first', 'second'] as const;

type ScannerCandidateProductsProps = {
	id: string;
	state: CandidateProductsState | undefined;
	onRetry: () => void;
};

/**
 * Lista produktów kandydata: miniatura (dotknięcie powiększa), nazwa i ilość. Wysokość ograniczona,
 * dłuższa lista przewija się w miejscu, żeby panel nie zasłaniał aparatu.
 */
export function ScannerCandidateProducts({
	id,
	state,
	onRetry,
}: ScannerCandidateProductsProps) {
	const {
		productList,
		productRow,
		productName,
		productQuantity,
		productSkeleton,
		productsNote,
		productsRetry,
	} = scannerCandidatesSheetStyles;

	if (!state || state.status === 'loading') {
		return (
			<div id={id} className={productList} aria-busy="true">
				{SKELETON_KEYS.map((key) => (
					<Skeleton key={key} className={productSkeleton} />
				))}
			</div>
		);
	}

	if (state.status === 'failed') {
		return (
			<p id={id} className={productsNote} role="alert">
				Nie udało się pobrać produktów.
				<button type="button" className={productsRetry} onClick={onRetry}>
					Spróbuj ponownie
				</button>
			</p>
		);
	}

	if (state.products.length === 0) {
		return (
			<p id={id} className={productsNote}>
				Brak pozycji tego zamówienia w indeksie.
			</p>
		);
	}

	return (
		<ul id={id} className={productList} aria-label="Produkty zamówienia">
			{state.products.map((product) => (
				<li key={product.position} className={productRow}>
					<ProductThumbnail
						ean={product.ean}
						name={product.name}
						imageUrl={product.imageUrl}
					/>
					<span className={productName}>{product.name}</span>
					<span className={productQuantity}>× {product.quantity}</span>
				</li>
			))}
		</ul>
	);
}
