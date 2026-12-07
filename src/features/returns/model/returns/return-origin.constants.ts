import type { ReturnMatchedBy } from '@/features/returns/model/returns/returns.types';

type ScannerMatchedBy = Exclude<ReturnMatchedBy, 'imported'>;

const SCANNER_MATCHED_BY = [
	'auto',
	'manual-pick',
	'manual-entry',
] as const satisfies readonly ScannerMatchedBy[];

const IMPORTED_RECEIVER_NAME = 'import z demo';

const SCANNED_LABEL_MAX_LENGTH = 64;

export {
	IMPORTED_RECEIVER_NAME,
	SCANNED_LABEL_MAX_LENGTH,
	SCANNER_MATCHED_BY,
	type ScannerMatchedBy,
};
