const NATIONAL_PHONE_LENGTH = 9;
const MAX_NATIONAL_PHONE_LENGTH = 11;
const INTERNATIONAL_PREFIX = '00';
const COUNTRY_CODES = [
	'420',
	'421',
	'370',
	'371',
	'372',
	'380',
	'359',
	'385',
	'386',
	'358',
	'353',
	'351',
	'352',
	'48',
	'49',
	'36',
	'40',
	'43',
	'33',
	'39',
	'34',
	'31',
	'32',
	'45',
	'46',
	'47',
	'44',
	'41',
	'30',
] as const;
const COUNTRY_CODES_WITHOUT_PREFIX = ['48', '420', '421'] as const;

/**
 * Zwraca ostatnie 9 cyfr telefonu (tak jak w indeksie zamówień) albo `null`, gdy ciąg cyfr nie wygląda na telefon.
 *
 * @remarks
 * Telefon to 9 cyfr albo numer z kierunkowym: po `00` (`+` zamień wcześniej na `00`) każdy znany kraj
 * z 9–11 cyframi numeru (`0049 151 23456789`), bez `00` tylko `48`, `420` i `421` z 9 cyframi (`420721211918`).
 * Dłuższe ciągi bez kierunkowego zostają numerami paczek.
 */
function toNationalPhoneDigits(digits: string): string | null {
	if (!/^\d+$/.test(digits)) {
		return null;
	}
	if (digits.length === NATIONAL_PHONE_LENGTH) {
		return digits;
	}
	if (digits.startsWith(INTERNATIONAL_PREFIX)) {
		return stripCountryCode(digits.slice(INTERNATIONAL_PREFIX.length), {
			countryCodes: COUNTRY_CODES,
			maxNationalLength: MAX_NATIONAL_PHONE_LENGTH,
		});
	}
	return stripCountryCode(digits, {
		countryCodes: COUNTRY_CODES_WITHOUT_PREFIX,
		maxNationalLength: NATIONAL_PHONE_LENGTH,
	});
}

type CountryCodeRules = {
	countryCodes: readonly string[];
	maxNationalLength: number;
};

function stripCountryCode(
	digits: string,
	{ countryCodes, maxNationalLength }: CountryCodeRules,
): string | null {
	const countryCode = countryCodes.find((code) => digits.startsWith(code));
	if (!countryCode) {
		return null;
	}
	const national = digits.slice(countryCode.length);
	const isNationalLength =
		national.length >= NATIONAL_PHONE_LENGTH &&
		national.length <= maxNationalLength;
	return isNationalLength ? national.slice(-NATIONAL_PHONE_LENGTH) : null;
}

export { toNationalPhoneDigits };
