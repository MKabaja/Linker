import type { Route } from 'next';
import { ProductsTable } from '@/features/products/components/products-table';
import { Pagination } from '@/shared/components/pagination';
import { requireUser } from '@/features/auth/server/services/current-user.service';
import {
	primaveraErrorMessageByCode,
	productNounByPluralRule,
} from '@/features/products/model/products.constants';
import { productsSearchParamsSchema } from '@/features/products/model/products.schemas';
import { getProductsPage } from '@/features/products/server/services/products.service';
import { formatCount } from '@/shared/lib/format-count';

export default async function ProductsPage(props: PageProps<'/products'>) {
	await requireUser();
	const { q, page } = productsSearchParamsSchema.parse(
		await props.searchParams,
	);
	const productsPage = await getProductsPage({ query: q, page });

	if (productsPage.status === 'error') {
		return (
			<p role="alert" className="text-danger">
				{primaveraErrorMessageByCode[productsPage.code]}
			</p>
		);
	}

	if (productsPage.totalCount === 0) {
		return <p className="text-dim">Brak produktów dla hasła „{q}”.</p>;
	}

	return (
		<>
			<ProductsTable status="ready" products={productsPage.products} />
			<Pagination
				label="Stronicowanie produktów"
				page={productsPage.page}
				pageCount={productsPage.pageCount}
				countLabel={formatCount(
					productsPage.totalCount,
					productNounByPluralRule,
				)}
				hrefForPage={(targetPage) => buildPageHref(q, targetPage)}
			/>
		</>
	);
}

function buildPageHref(query: string, page: number): Route {
	const params = new URLSearchParams({ page: String(page) });

	if (query !== '') {
		params.set('q', query);
	}

	return `/products?${params}`;
}
