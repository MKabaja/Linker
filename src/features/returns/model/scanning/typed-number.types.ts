import type { ExistingReturn } from '@/features/returns/model/scanning/order-search.types';

type TypedNumberCandidate = {
	orderId: number;
	packageNumber: string | null;
	returnReference: string | null;
	customerName: string;
	orderedAt: string;
	existingReturn: ExistingReturn | null;
};

type TypedNumberSearchResult =
	| { status: 'ok'; candidates: TypedNumberCandidate[] }
	| { status: 'invalid' };

type PendingReturnProductView = { name: string; quantity: number };

type PendingReturnView = {
	returnId: number;
	orderId: number;
	referenceNumber: string;
	packageNumber: string;
	customerName: string;
	postcode: string;
	addedAt: string;
	products: PendingReturnProductView[];
};

export type {
	PendingReturnProductView,
	PendingReturnView,
	TypedNumberCandidate,
	TypedNumberSearchResult,
};
