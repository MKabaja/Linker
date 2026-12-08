import type { PrimaveraErrorCode } from './products.types';

type ProductNounByPluralRule = Record<Intl.LDMLPluralRule, string>;

type PrimaveraErrorMessageByCode = Record<PrimaveraErrorCode, string>;

const PRODUCTS_PAGE_SIZE = 50;
const PRODUCTS_SEARCH_MAX_LENGTH = 100;
const PRODUCT_THUMBNAILS_URL = 'https://orders.pvex.pl/thumbs';
const OPTIMIZED_IMAGE_HOSTNAME = 'kozackadrogeria.pl';

const productNounByPluralRule: ProductNounByPluralRule = {
	zero: 'produktów',
	one: 'produkt',
	two: 'produkty',
	few: 'produkty',
	many: 'produktów',
	other: 'produktu',
};

const primaveraErrorMessageByCode: PrimaveraErrorMessageByCode = {
	MISSING_TOKEN: 'Brak tokenu Primavery. Ustaw PRIMAVERA_TOKEN w .env.local.',
	UNAUTHORIZED: 'Primavera odrzuciła token. Sprawdź PRIMAVERA_TOKEN.',
	UNAVAILABLE: 'Primavera nie odpowiada. Spróbuj ponownie za chwilę.',
	EMPTY_RESPONSE: 'Primavera zwróciła pusty cennik.',
	INVALID_FORMAT: 'Cennik z Primavery ma nieoczekiwany format.',
	UNKNOWN: 'Nie udało się pobrać produktów z Primavery.',
};

export {
	OPTIMIZED_IMAGE_HOSTNAME,
	PRODUCT_THUMBNAILS_URL,
	PRODUCTS_PAGE_SIZE,
	PRODUCTS_SEARCH_MAX_LENGTH,
	primaveraErrorMessageByCode,
	productNounByPluralRule,
};
