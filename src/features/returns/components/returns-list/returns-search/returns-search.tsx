'use client';

import type { Route } from 'next';
import { useId } from 'react';
import { Input } from '@/shared/components/input';
import { useUrlSearchText } from '@/shared/hooks/use-url-search-text';
import { RETURNS_SEARCH_MAX_LENGTH } from '@/features/returns/model/returns/returns-list.constants';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
import { toReturnsListSearch } from '@/features/returns/utils/returns/returns-list-query';
import { returnsSearchStyles } from './returns-search.styles';

type ReturnsSearchProps = { scope: ReturnsListScope };

export function ReturnsSearch({ scope }: ReturnsSearchProps) {
	const inputId = useId();
	const { searchText, changeSearchText, isPending } = useUrlSearchText(
		(query): Route =>
			`/returns${toReturnsListSearch({ ...scope, searchText: query })}`,
	);

	return (
		<search
			data-pending={isPending || undefined}
			className={returnsSearchStyles.search}
		>
			<label htmlFor={inputId} className={returnsSearchStyles.label}>
				Szukaj zwrotów
			</label>
			<Input
				id={inputId}
				type="search"
				value={searchText}
				onValueChange={changeSearchText}
				placeholder="Zamówienie, ZO, WMS lub nazwisko"
				maxLength={RETURNS_SEARCH_MAX_LENGTH}
				autoComplete="off"
			/>
		</search>
	);
}
