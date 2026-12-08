type ShopMatchingConfig = {
	postcode: string;
	textMarkers: readonly string[];
	phoneSuffix: string;
	phone: string;
	shopNameMasks: readonly (readonly string[])[];
	intermediaryPostcodes: readonly string[];
	intermediaryPhones: readonly string[];
	orderIdPrefix: string;
	orderIdLength: number;
	shippingStatusIds: readonly number[];
};

type ReturnKind = 'full' | 'partial';

type ReturnItemCondition = 'accepted' | 'damaged';

type ReturnEventKind = 'created' | 'updated' | 'deleted' | 'restored';

type ReturnedQuantities = { quantityOrdered: number; quantityReceived: number };

type ReturnItem = ReturnedQuantities & {
	id: number;
	orderProductId: number | null;
	name: string;
	ean: string;
	sku: string;
	condition: ReturnItemCondition;
};

type ReturnCorrection = { at: Date; byName: string | null };

type ReturnRefund = { at: Date; byName: string | null };

type RefundByReturnId = Record<number, ReturnRefund>;

type ReturnDeletion = { at: Date; byName: string };

type ReturnRecord = {
	id: number;
	orderId: number;
	source: string;
	waproOrderNumber: string;
	wmsCode: string;
	note: string;
	matchedBy: ReturnMatchedBy;
	scannedLabel: string | null;
	correction: ReturnCorrection | null;
	receivedBy: { id: number | null; name: string };
	createdAt: Date;
	updatedAt: Date;
	deletion: ReturnDeletion | null;
	kind: ReturnKind;
	items: ReturnItem[];
};

type ReturnSnapshot = { note: string; items: ReturnItem[] };

type ReturnEvent = {
	id: number;
	kind: ReturnEventKind;
	createdAt: Date;
	userName: string;
	snapshot: ReturnSnapshot;
};

type ReturnDetails = ReturnRecord & { events: ReturnEvent[] };

type ReturnNeighbors = {
	previousReturnId: number | null;
	nextReturnId: number | null;
};

type DayReturns = {
	date: string;
	returns: ReturnRecord[];
	summary: {
		total: number;
		full: number;
		partial: number;
		withoutCorrection: number;
	};
};

type CreateReturnResult =
	| { status: 'created'; returnRecord: ReturnRecord }
	| {
			status: 'duplicate';
			returnRecord: ReturnRecord;
			existingReturn: DuplicateReturnWarning;
	  }
	| { status: 'notFound' }
	| { status: 'error'; message: string };

type UpdateReturnResult =
	| { status: 'updated'; returnRecord: ReturnRecord }
	| { status: 'deleted' }
	| { status: 'notFound' };

type DeleteReturnResult = { status: 'deleted' } | { status: 'notFound' };

type RestoreReturnResult = { status: 'restored' } | { status: 'notFound' };

type SetReturnCorrectionResult =
	| { status: 'updated'; correction: ReturnCorrection | null }
	| { status: 'deleted' }
	| { status: 'notFound' };

type SetReturnRefundResult =
	| { status: 'updated'; refund: ReturnRefund | null }
	| { status: 'deleted' }
	| { status: 'notFound' };

type OrderDetailsItem = {
	position: number;
	orderProductId: number | null;
	name: string;
	ean: string;
	sku: string;
	quantity: number;
};

type OrderDetailsPackage = {
	courierCode: string;
	packageNumber: string;
	innerNumber: string;
	isReturn: boolean;
};

/**
 * Dane zamówienia zapisywane w zwrocie, bo indeks zamówień przechowuje tylko ostatnie 45 dni.
 * `customerName` jest znormalizowane (małe litery, bez polskich znaków) i służy do wyszukiwania.
 */
type ReturnOrderSnapshot = {
	customerName: string;
	waproOrderNumber: string;
	wmsCode: string;
};

type OrderDetails = ReturnOrderSnapshot & {
	orderId: number;
	externalOrderId: string;
	source: string;
	statusId: number;
	statusName: string;
	dateAdd: Date;
	dateConfirmed: Date | null;
	items: OrderDetailsItem[];
	packages: OrderDetailsPackage[];
};

type OrderDetailsResult =
	| { status: 'found'; order: OrderDetails }
	| { status: 'notFound' }
	| { status: 'error'; message: string };

type CsvFile = { fileName: string; content: string };

type ReturnMatchedBy = 'auto' | 'manual-pick' | 'manual-entry' | 'imported';

type DuplicateReturnWarning = {
	returnId: number;
	orderId: number;
	receivedAt: Date;
	receivedAtLabel: string;
	receivedByName: string;
	kind: ReturnKind;
	kindLabel: string;
	deletedAtLabel: string | null;
	deletedByName: string | null;
};

export type {
	CreateReturnResult,
	CsvFile,
	DayReturns,
	DeleteReturnResult,
	DuplicateReturnWarning,
	OrderDetails,
	OrderDetailsItem,
	OrderDetailsPackage,
	OrderDetailsResult,
	RefundByReturnId,
	RestoreReturnResult,
	ReturnCorrection,
	ReturnDeletion,
	ReturnDetails,
	ReturnEvent,
	ReturnEventKind,
	ReturnedQuantities,
	ReturnItem,
	ReturnItemCondition,
	ReturnKind,
	ReturnMatchedBy,
	ReturnNeighbors,
	ReturnOrderSnapshot,
	ReturnRecord,
	ReturnRefund,
	ReturnSnapshot,
	SetReturnCorrectionResult,
	SetReturnRefundResult,
	ShopMatchingConfig,
	UpdateReturnResult,
};
