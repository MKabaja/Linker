import { dayCountByRange } from '@/features/returns/model/returns/returns-list.constants';
import type {
	ReturnsDateBounds,
	ReturnsListCriteria,
	ReturnsListScope,
	ReturnsRange,
	ReturnsSearch,
} from '@/features/returns/model/returns/returns-list.types';
import { normalizeText } from '@/features/returns/utils/normalize-text';

type DateBoundsResolver = (
	scope: ReturnsListScope,
	today: string,
) => ReturnsDateBounds;

type DateBoundsResolverByRange = Record<ReturnsRange, DateBoundsResolver>;

const MILLISECONDS_PER_DAY = 86_400_000;
const ORDER_ID_PATTERN = /^\d{1,15}$/;

const dateBoundsResolverByRange: DateBoundsResolverByRange = {
	day: ({ date }) => ({ fromDate: date ?? null, toDate: date ?? null }),
	'7d': (_, today) => resolveLastDays(dayCountByRange['7d'], today),
	'30d': (_, today) => resolveLastDays(dayCountByRange['30d'], today),
	all: () => ({ fromDate: null, toDate: null }),
};

/**
 * Zamienia zakres listy zwrotów na kryteria zapytania: granice dni w strefie Europe/Warsaw i rozbite wyszukiwanie.
 *
 * @remarks `today` to dzisiejsza data w Polsce (`YYYY-MM-DD`). Zakres `day` bez daty nie ogranicza dni.
 * Zakresy `7d` i `30d` obejmują dzisiejszy dzień. Pusty tekst wyszukiwania daje `search: null`.
 */
function toReturnsListCriteria(
	scope: ReturnsListScope,
	today: string,
): ReturnsListCriteria {
	return {
		sort: scope.sort,
		correction: scope.correction,
		refund: scope.refund,
		...dateBoundsResolverByRange[scope.range](scope, today),
		search: parseReturnsSearch(scope.searchText),
	};
}

function resolveLastDays(dayCount: number, today: string): ReturnsDateBounds {
	const todayMilliseconds = Date.parse(`${today}T00:00:00Z`);
	const fromDate = new Date(
		todayMilliseconds - (dayCount - 1) * MILLISECONDS_PER_DAY,
	);

	return { fromDate: fromDate.toISOString().slice(0, 10), toDate: null };
}

function parseReturnsSearch(searchText: string): ReturnsSearch | null {
	const codeFragment = searchText.trim();

	if (codeFragment === '') {
		return null;
	}

	if (ORDER_ID_PATTERN.test(codeFragment)) {
		return { orderId: Number(codeFragment), codeFragment, nameWords: [] };
	}

	return {
		orderId: null,
		codeFragment,
		nameWords: normalizeText(codeFragment).split(' ').filter(Boolean),
	};
}

export { toReturnsListCriteria };
