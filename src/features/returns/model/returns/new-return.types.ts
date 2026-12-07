import type {
	ReturnItem,
	ReturnMatchedBy,
} from '@/features/returns/model/returns/returns.types';

type NewReturnItem = Omit<ReturnItem, 'id'> & { position: number };

type NewReturn = {
	orderId: number;
	source: string;
	note: string;
	receivedBy: number | null;
	matchedBy: ReturnMatchedBy;
	scannedLabel: string | null;
	items: NewReturnItem[];
	createdAt: Date;
	updatedAt: Date;
};

export type { NewReturn, NewReturnItem };
