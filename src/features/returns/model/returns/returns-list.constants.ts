import type {
	ReturnsCorrectionFilter,
	ReturnsListFilters,
	ReturnsRange,
	ReturnsRefundFilter,
	ReturnsSort,
} from '@/features/returns/model/returns/returns-list.types';

type SortLabelBySort = Record<ReturnsSort, string>;

type CorrectionFilterLabelByFilter = Record<ReturnsCorrectionFilter, string>;

type ReturnNounByPluralRule = Record<Intl.LDMLPluralRule, string>;

type RefundFilterLabelByFilter = Record<ReturnsRefundFilter, string>;

type RangeLabelByRange = Record<ReturnsRange, string>;

type DayCountByRange = Record<Exclude<ReturnsRange, 'day' | 'all'>, number>;

const RETURNS_PAGE_SIZE = 50;
const RETURNS_SEARCH_MAX_LENGTH = 100;

const RETURNS_SORTS = [
	'scanned-desc',
	'scanned-asc',
	'order-asc',
	'order-desc',
] as const satisfies readonly ReturnsSort[];

const RETURNS_CORRECTION_FILTERS = [
	'all',
	'without',
	'with',
] as const satisfies readonly ReturnsCorrectionFilter[];

const RETURNS_REFUND_FILTERS = [
	'all',
	'without',
	'with',
] as const satisfies readonly ReturnsRefundFilter[];

const RETURNS_RANGES = [
	'day',
	'7d',
	'30d',
	'all',
] as const satisfies readonly ReturnsRange[];

const defaultReturnsListFilters: ReturnsListFilters = {
	sort: 'scanned-desc',
	correction: 'all',
	refund: 'all',
	range: 'all',
	searchText: '',
};

const sortLabelBySort: SortLabelBySort = {
	'scanned-desc': 'Skanowanie: najnowsze',
	'scanned-asc': 'Skanowanie: najstarsze',
	'order-asc': 'Zamówienie: rosnąco',
	'order-desc': 'Zamówienie: malejąco',
};

const correctionFilterLabelByFilter: CorrectionFilterLabelByFilter = {
	all: 'Wszystkie',
	without: 'Bez korekty',
	with: 'Z korektą',
};

const refundFilterLabelByFilter: RefundFilterLabelByFilter = {
	all: 'Wszystkie',
	without: 'Niezwrócone',
	with: 'Zwrócone',
};

const rangeLabelByRange: RangeLabelByRange = {
	day: 'Dzień',
	'7d': '7 dni',
	'30d': '30 dni',
	all: 'Wszystkie',
};

const returnNounByPluralRule: ReturnNounByPluralRule = {
	zero: 'zwrotów',
	one: 'zwrot',
	two: 'zwroty',
	few: 'zwroty',
	many: 'zwrotów',
	other: 'zwrotu',
};

const dayCountByRange: DayCountByRange = {
	'7d': 7,
	'30d': 30,
};

export {
	correctionFilterLabelByFilter,
	dayCountByRange,
	defaultReturnsListFilters,
	RETURNS_CORRECTION_FILTERS,
	RETURNS_PAGE_SIZE,
	RETURNS_RANGES,
	RETURNS_REFUND_FILTERS,
	RETURNS_SEARCH_MAX_LENGTH,
	RETURNS_SORTS,
	rangeLabelByRange,
	refundFilterLabelByFilter,
	returnNounByPluralRule,
	sortLabelBySort,
};
