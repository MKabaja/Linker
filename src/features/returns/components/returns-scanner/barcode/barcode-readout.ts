import type { ShopMatchingConfig } from '@/features/returns/model/returns/returns.types';
import type {
	RawRead,
	Rect,
} from '@/features/returns/model/scanning/traces.types';
import { normalizeCode } from '@/features/returns/utils/normalize-text';
import {
	type Carrier,
	detectCarrier,
	isInpostReturnNumber,
} from '@/features/returns/utils/reading/carrier';
import { readFromBarcode } from '@/features/returns/utils/reading/read-classifier';
import type { DetectedCode } from './barcode-reader';

type BarcodeReadout = {
	reads: RawRead[];
	carriers: Carrier[];
	returnLabelBoxes: (Rect | undefined)[];
};

/**
 * Zamienia kody z jednej klatki na odczyty do szukania, rozpoznanych przewoźników (w kolejności kodów)
 * i ramki kodów zwrotnych InPost, pod którymi OCR czyta pasek z numerem paczki.
 *
 * @remarks Kod zwrotny InPost i kody sklepu nie dają odczytu. Kod bez rozpoznanego przewoźnika nie trafia do `carriers`.
 */
export function toBarcodeReadout(
	codes: DetectedCode[],
	shop: ShopMatchingConfig,
): BarcodeReadout {
	const readout: BarcodeReadout = {
		reads: [],
		carriers: [],
		returnLabelBoxes: [],
	};

	for (const { value, bbox } of codes) {
		const carrier = detectCarrier(value);
		if (carrier) {
			readout.carriers.push(carrier);
		}
		if (isInpostReturnNumber(normalizeCode(value))) {
			readout.returnLabelBoxes.push(bbox);
		}
		const read = readFromBarcode(value, bbox, shop);
		if (read) {
			readout.reads.push(read);
		}
	}

	return readout;
}
