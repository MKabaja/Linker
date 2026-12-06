import { describe, expect, it } from 'vitest';
import {
	KOZACKA_SHOP,
	LABEL_CODES,
} from '@/features/returns/utils/fixtures.test-helper';
import { toBarcodeReadout } from './barcode-readout';

const INPOST_RETURN_LABEL = '620999669102333123456789';
const BOX = { x: 10, y: 20, width: 40, height: 40 };

describe('toBarcodeReadout', () => {
	it('kod paczki daje odczyt do szukania i przewoźnika', () => {
		const readout = toBarcodeReadout(
			[{ value: LABEL_CODES.inpost[0], bbox: BOX }],
			KOZACKA_SHOP,
		);

		expect(readout.reads.map((read) => read.kind)).toEqual(['package']);
		expect(readout.carriers).toEqual(['inpost']);
		expect(readout.returnLabelBoxes).toEqual([]);
	});

	it('kod zwrotny InPost nie jest tropem, ale wskazuje miejsce paska z numerem paczki dla OCR', () => {
		const readout = toBarcodeReadout(
			[{ value: INPOST_RETURN_LABEL, bbox: BOX }],
			KOZACKA_SHOP,
		);

		expect(readout.reads).toEqual([]);
		expect(readout.returnLabelBoxes).toEqual([BOX]);
	});

	it('kod trasy z kodem pocztowym sklepu nie daje odczytu', () => {
		const readout = toBarcodeReadout(
			[{ value: LABEL_CODES.dhlRouting, bbox: undefined }],
			KOZACKA_SHOP,
		);

		expect(readout.reads).toEqual([]);
	});

	it('kod bez rozpoznanego przewoźnika nie wypiera przewoźnika z wcześniejszego kodu', () => {
		const readout = toBarcodeReadout(
			[
				{ value: LABEL_CODES.dpdParcel[0], bbox: undefined },
				{ value: 'XYZ123', bbox: undefined },
			],
			KOZACKA_SHOP,
		);

		expect(readout.carriers).toEqual(['dpd']);
	});
});
