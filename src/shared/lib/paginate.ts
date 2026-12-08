type PageRequest = {
	page: number;
	pageSize: number;
};

export type Page<T> = {
	items: T[];
	totalCount: number;
	page: number;
	pageCount: number;
};

export type PageWindow = {
	page: number;
	pageCount: number;
	offset: number;
};

/**
 * Zwraca jedną stronę listy.
 *
 * Numer strony większy niż liczba stron jest przycinany do ostatniej strony.
 * Pusta lista daje jedną pustą stronę.
 */
export function paginate<T>(items: T[], request: PageRequest): Page<T> {
	const totalCount = items.length;
	const { page, pageCount, offset } = resolvePageWindow(totalCount, request);

	return {
		items: items.slice(offset, offset + request.pageSize),
		totalCount,
		page,
		pageCount,
	};
}

/**
 * Liczy numer strony, liczbę stron i przesunięcie dla listy o `totalCount` elementach,
 * np. do zapytania z `limit`/`offset`. Przycina numer strony jak {@link paginate}.
 */
export function resolvePageWindow(
	totalCount: number,
	{ page, pageSize }: PageRequest,
): PageWindow {
	const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
	const currentPage = Math.min(page, pageCount);

	return {
		page: currentPage,
		pageCount,
		offset: (currentPage - 1) * pageSize,
	};
}
