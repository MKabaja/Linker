type IndexedOrderRecord = {
	orderId: number;
	externalOrderId: string;
	source: string;
	sourceId: number;
	statusId: number;
	dateAdd: Date;
	dateConfirmed: Date | null;
	firstNameNormalized: string;
	lastNameNormalized: string;
	phoneDigits: string;
	postcode: string;
	cityNormalized: string;
	waproOrderNumber: string;
	wmsCode: string;
};

type IndexedOrderItem = {
	position: number;
	orderProductId: number | null;
	productId: string;
	name: string;
	ean: string;
	sku: string;
	quantity: number;
};

type IndexedPackage = {
	packageNumber: string;
	innerNumber: string;
	courierCode: string;
	isReturn: boolean;
};

type OrderIndexEntry = {
	order: IndexedOrderRecord;
	items: IndexedOrderItem[];
	packages: IndexedPackage[];
};

type RemoteResult<T> =
	| { status: 'ok'; data: T }
	| { status: 'disabled' }
	| { status: 'error'; code: string; message: string };

type SyncSummary =
	| {
			status: 'ok';
			fetchedOrders: number;
			pages: number;
			removedOrders: number;
			pendingPackages: number;
	  }
	| { status: 'disabled' }
	| { status: 'busy' }
	| { status: 'error'; message: string };

type PackagesSyncSummary =
	| { status: 'ok'; checkedOrders: number; pendingPackages: number }
	| { status: 'disabled' }
	| { status: 'busy' }
	| { status: 'error'; checkedOrders: number; message: string };

export type {
	IndexedOrderItem,
	IndexedOrderRecord,
	IndexedPackage,
	OrderIndexEntry,
	PackagesSyncSummary,
	RemoteResult,
	SyncSummary,
};
