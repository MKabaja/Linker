type ReturnsSort = 'scanned-desc' | 'scanned-asc' | 'order-asc' | 'order-desc';

type ReturnsCorrectionFilter = 'all' | 'without' | 'with';

type ReturnsListFilters = {
	sort: ReturnsSort;
	correction: ReturnsCorrectionFilter;
};

type ReturnsListScope = ReturnsListFilters & { date?: string };

export type {
	ReturnsCorrectionFilter,
	ReturnsListFilters,
	ReturnsListScope,
	ReturnsSort,
};
