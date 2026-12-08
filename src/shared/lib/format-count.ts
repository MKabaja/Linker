type NounByPluralRule = Record<Intl.LDMLPluralRule, string>;

const pluralRules = new Intl.PluralRules('pl-PL');

/**
 * Zwraca liczbę z rzeczownikiem w formie zgodnej z polską odmianą, np. `1 produkt`, `5 produktów`, `1 234 produkty`.
 */
function formatCount(
	count: number,
	nounByPluralRule: NounByPluralRule,
): string {
	const noun = nounByPluralRule[pluralRules.select(count)];

	return `${count.toLocaleString('pl-PL')} ${noun}`;
}

export { formatCount, type NounByPluralRule };
