type OrderCustomer = {
	name: string;
	login: string;
	phone: string;
	email: string;
	deliveryAddress: string;
	deliveryMethod: string;
	paymentMethod: string;
};

type PickPackEvent = { actionType: number; profileName: string; at: Date };

type TrackingEvent = { status: number; at: Date };

type OrderPacking = { packerName: string; packedAt: Date };

type ShipmentDate = {
	kind: 'shipped' | 'labelCreated';
	at: Date;
};

type OrderShipping = {
	packageCount: number;
	packing: OrderPacking | null;
	shipmentDate: ShipmentDate | null;
};

type OrderLiveDetails = { customer: OrderCustomer; shipping: OrderShipping };

type OrderLiveDetailsResult =
	| { status: 'ok'; details: OrderLiveDetails }
	| { status: 'disabled' }
	| { status: 'error'; message: string };

export type {
	OrderCustomer,
	OrderLiveDetails,
	OrderLiveDetailsResult,
	OrderPacking,
	OrderShipping,
	PickPackEvent,
	ShipmentDate,
	TrackingEvent,
};
