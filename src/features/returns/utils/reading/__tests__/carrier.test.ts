import { describe, expect, it } from 'vitest';
import { LABEL_CODES } from '@/features/returns/utils/matching/__tests__/fixtures.test-helper';
import {
	detectCarrier,
	extractDpdParcelNumber,
	isInpostReturnNumber,
} from '@/features/returns/utils/reading/carrier';

describe('detectCarrier', () => {
	it.each([
		[LABEL_CODES.inpostAllegroReturn, 'inpost-zwrot'],
		[LABEL_CODES.inpost[0], 'inpost'],
		[LABEL_CODES.inpost[1], 'inpost'],
		[LABEL_CODES.dpdFull[0], 'dpd'],
		[LABEL_CODES.dpdParcel[0], 'dpd'],
		[LABEL_CODES.allegroOne, 'allegro-one'],
		[LABEL_CODES.dhl[0], 'dhl'],
		[LABEL_CODES.dhl[1], 'dhl'],
		['PX1234567890', 'poczta-polska'],
		[LABEL_CODES.orlen, 'orlen'],
		['620999669102333123456789', 'inpost-zwrot'],
	])('%s → %s', (code, carrier) => {
		expect(detectCarrier(code)).toBe(carrier);
	});

	it('zwrot Allegro przez InPost (600000…) nie jest numerem zwrotnym nieznanym BaseLinkerowi', () => {
		expect(isInpostReturnNumber(LABEL_CODES.inpostAllegroReturn)).toBe(false);
	});
});

describe('extractDpdParcelNumber', () => {
	it('z pełnego kodu DPD bierze numer paczki', () => {
		expect(extractDpdParcelNumber('10324321055513876329U101616')).toBe(
			'1055513876329U',
		);
		expect(extractDpdParcelNumber('1055513876329U')).toBeNull();
	});
});
