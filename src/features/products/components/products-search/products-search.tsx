'use client';

import type { Route } from 'next';
import { useId } from 'react';
import { Input } from '@/shared/components/input';
import { useUrlSearchText } from '@/shared/hooks/use-url-search-text';
import { PRODUCTS_SEARCH_MAX_LENGTH } from '@/features/products/model/products.constants';
import { productsSearchStyles } from './products-search.styles';

export function ProductsSearch() {
	const inputId = useId();
	const { searchText, changeSearchText, isPending } =
		useUrlSearchText(buildSearchHref);

	return (
		<search
			data-pending={isPending || undefined}
			className={productsSearchStyles.search}
		>
			<label htmlFor={inputId} className={productsSearchStyles.label}>
				Szukaj produktów
			</label>
			<Input
				id={inputId}
				type="search"
				value={searchText}
				onValueChange={changeSearchText}
				placeholder="EAN lub nazwa produktu"
				maxLength={PRODUCTS_SEARCH_MAX_LENGTH}
				autoComplete="off"
			/>
		</search>
	);
}

function buildSearchHref(query: string): Route {
	if (query === '') {
		return '/products';
	}

	return `/products?${new URLSearchParams({ q: query })}`;
}
