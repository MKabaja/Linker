import { describe, expect, it } from 'vitest';
import { defaultReturnsListFilters } from '@/features/returns/model/returns/returns-list.constants';
import { returnsListSearchParamsSchema } from '@/features/returns/model/returns/returns-page.schemas';
import { toReturnsListSearch } from '@/features/returns/utils/returns/returns-list-query';

describe('toReturnsListSearch', () => {
	it('pomija wartości domyślne', () => {
		expect(toReturnsListSearch(defaultReturnsListFilters)).toBe('');
		expect(
			toReturnsListSearch({ ...defaultReturnsListFilters, date: '2026-11-27' }),
		).toBe('?date=2026-11-27');
	});

	it('zapisuje sortowanie, filtr i dzień', () => {
		expect(
			toReturnsListSearch({
				...defaultReturnsListFilters,
				date: '2026-11-27',
				sort: 'order-asc',
				correction: 'without',
			}),
		).toBe('?date=2026-11-27&sort=order-asc&correction=without');
	});

	it('daje ten sam zakres po odczycie schematem', () => {
		const scope = {
			date: '2026-11-26',
			sort: 'scanned-asc',
			correction: 'with',
			refund: 'all',
			range: 'day',
			searchText: '',
		} as const;
		const params = Object.fromEntries(
			new URLSearchParams(toReturnsListSearch(scope)),
		);

		expect(returnsListSearchParamsSchema.parse(params)).toEqual(scope);
	});
});

describe('returnsListSearchParamsSchema', () => {
	it('podstawia wartości domyślne dla braku i błędnych wartości', () => {
		expect(
			returnsListSearchParamsSchema.parse({
				date: '27.11.2026',
				sort: 'random',
				correction: ['with', 'without'],
			}),
		).toEqual({ ...defaultReturnsListFilters, date: undefined });
	});
});
