type ReturnsSort = 'scanned-desc' | 'scanned-asc' | 'order-asc' | 'order-desc';

type ReturnsCorrectionFilter = 'all' | 'without' | 'with';

type ReturnsRange = 'day' | '7d' | '30d' | 'all';

type ReturnsListFilters = {
	sort: ReturnsSort;
	correction: ReturnsCorrectionFilter;
	range: ReturnsRange;
	searchText: string;
};

type ReturnsListScope = ReturnsListFilters & { date?: string };

type ReturnsDateBounds = { fromDate: string | null; toDate: string | null };

type ReturnsSearch = {
	orderId: number | null;
	codeFragment: string;
	nameWords: string[];
};

type ReturnsListCriteria = Pick<ReturnsListFilters, 'sort' | 'correction'> &
	ReturnsDateBounds & { search: ReturnsSearch | null };

export type {
	ReturnsCorrectionFilter,
	ReturnsDateBounds,
	ReturnsListCriteria,
	ReturnsListFilters,
	ReturnsListScope,
	ReturnsRange,
	ReturnsSearch,
	ReturnsSort,
};
