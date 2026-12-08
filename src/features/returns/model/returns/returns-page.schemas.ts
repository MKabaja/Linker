import { z } from 'zod';
import { MAX_INTEGER_ID } from '@/features/returns/model/returns/returns.constants';
import {
	defaultReturnsListFilters,
	RETURNS_CORRECTION_FILTERS,
	RETURNS_RANGES,
	RETURNS_REFUND_FILTERS,
	RETURNS_SEARCH_MAX_LENGTH,
	RETURNS_SORTS,
} from '@/features/returns/model/returns/returns-list.constants';

type SearchTextParams = { q: string };

type RenamedSearchText<Params extends SearchTextParams> = Omit<Params, 'q'> & {
	searchText: string;
};

const returnPageParamsSchema = z.object({
	returnId: z.coerce.number().int().positive().max(MAX_INTEGER_ID),
});

const returnsListParamsSchema = z.object({
	date: z.iso.date().optional().catch(undefined),
	sort: z.enum(RETURNS_SORTS).catch(defaultReturnsListFilters.sort),
	correction: z
		.enum(RETURNS_CORRECTION_FILTERS)
		.catch(defaultReturnsListFilters.correction),
	refund: z
		.enum(RETURNS_REFUND_FILTERS)
		.catch(defaultReturnsListFilters.refund),
	range: z.enum(RETURNS_RANGES).catch(defaultReturnsListFilters.range),
	q: z
		.string()
		.trim()
		.max(RETURNS_SEARCH_MAX_LENGTH)
		.refine((text) => !text.includes('\0'))
		.catch(defaultReturnsListFilters.searchText),
});

const returnsListSearchParamsSchema =
	returnsListParamsSchema.transform(renameSearchText);

const returnPageSearchParamsSchema = returnsListParamsSchema
	.extend({
		duplicate: z
			.literal('1')
			.transform(() => true)
			.optional()
			.catch(undefined),
	})
	.transform(renameSearchText);

const returnsListPageSchema = z.object({
	page: z.coerce.number().int().min(1).catch(1),
});

const returnsSortSchema = z.enum(RETURNS_SORTS);

function renameSearchText<Params extends SearchTextParams>({
	q,
	...params
}: Params): RenamedSearchText<Params> {
	return { ...params, searchText: q };
}

export {
	returnPageParamsSchema,
	returnPageSearchParamsSchema,
	returnsListPageSchema,
	returnsListSearchParamsSchema,
	returnsSortSchema,
};
