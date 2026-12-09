type ReturnsTableColumn = (typeof RETURNS_TABLE_COLUMNS)[number];

const RETURNS_TABLE_COLUMNS = [
	'products',
	'receivedAt',
	'order',
	'kind',
	'quantity',
	'correction',
	'waproOrder',
	'wms',
	'source',
	'refund',
	'note',
] as const;

export { RETURNS_TABLE_COLUMNS, type ReturnsTableColumn };
