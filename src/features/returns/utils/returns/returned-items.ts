import type { ReturnItem } from '@/features/returns/model/returns/returns.types';

export function selectReturnedItems(items: ReturnItem[]): ReturnItem[] {
	return items.filter((item) => item.quantityReceived > 0);
}
