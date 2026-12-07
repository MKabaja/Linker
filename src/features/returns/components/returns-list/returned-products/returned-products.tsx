'use client';

import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { Suspense, use } from 'react';
import { ProductThumbnail } from '@/features/products/components/product-thumbnail';
import { Skeleton } from '@/shared/components/skeleton';
import type { ImageUrlByItemId } from '@/features/returns/model/returns/product-images.types';
import type { ReturnItem } from '@/features/returns/model/returns/returns.types';
import { selectReturnedItems } from '@/features/returns/utils/returns/returned-items';
import { returnedProductsStyles } from './returned-products.styles';

type ReturnedProductsProps = {
	items: ReturnItem[];
	imageUrlByItemIdPromise: Promise<ImageUrlByItemId>;
};

type ResolvedProductsProps = {
	returnedItems: ReturnItem[];
	imageUrlByItemIdPromise: Promise<ImageUrlByItemId>;
};

type MoreProductsProps = {
	returnedItems: ReturnItem[];
	imageUrlByItemId: ImageUrlByItemId;
};

const HOVER_DELAY_MILLISECONDS = 150;
const HOVER_CLOSE_DELAY_MILLISECONDS = 150;
const POPUP_OFFSET_PX = 6;
const VIEWPORT_PADDING_PX = 8;

export function ReturnedProducts({
	items,
	imageUrlByItemIdPromise,
}: ReturnedProductsProps) {
	const { none, skeleton } = returnedProductsStyles;
	const returnedItems = selectReturnedItems(items);

	if (returnedItems.length === 0) {
		return (
			<span className={none}>
				—<span className="sr-only">brak zwróconych produktów</span>
			</span>
		);
	}

	return (
		<Suspense fallback={<Skeleton className={skeleton} />}>
			<ResolvedProducts
				returnedItems={returnedItems}
				imageUrlByItemIdPromise={imageUrlByItemIdPromise}
			/>
		</Suspense>
	);
}

function ResolvedProducts({
	returnedItems,
	imageUrlByItemIdPromise,
}: ResolvedProductsProps) {
	const { cell } = returnedProductsStyles;
	const imageUrlByItemId = use(imageUrlByItemIdPromise);
	const [firstItem] = returnedItems;

	return (
		<span className={cell}>
			<ProductThumbnail
				ean={firstItem.ean}
				name={firstItem.name}
				imageUrl={imageUrlByItemId[firstItem.id]}
			/>
			{returnedItems.length > 1 && (
				<MoreProducts
					returnedItems={returnedItems}
					imageUrlByItemId={imageUrlByItemId}
				/>
			)}
		</span>
	);
}

function MoreProducts({ returnedItems, imageUrlByItemId }: MoreProductsProps) {
	const {
		moreTrigger,
		positioner,
		popup,
		list,
		listItem,
		itemText,
		itemName,
		itemMeta,
	} = returnedProductsStyles;
	const hiddenCount = returnedItems.length - 1;

	return (
		<PopoverPrimitive.Root>
			<PopoverPrimitive.Trigger
				openOnHover
				delay={HOVER_DELAY_MILLISECONDS}
				closeDelay={HOVER_CLOSE_DELAY_MILLISECONDS}
				className={moreTrigger}
				aria-label={`Pokaż wszystkie zwrócone produkty (${returnedItems.length})`}
			>
				+{hiddenCount}
			</PopoverPrimitive.Trigger>
			<PopoverPrimitive.Portal>
				<PopoverPrimitive.Positioner
					side="bottom"
					align="start"
					sideOffset={POPUP_OFFSET_PX}
					collisionPadding={VIEWPORT_PADDING_PX}
					className={positioner}
				>
					<PopoverPrimitive.Popup
						className={popup}
						aria-label="Zwrócone produkty"
					>
						<ul className={list}>
							{returnedItems.map((item) => (
								<li key={item.id} className={listItem}>
									<ProductThumbnail
										ean={item.ean}
										name={item.name}
										imageUrl={imageUrlByItemId[item.id]}
									/>
									<span className={itemText}>
										<span className={itemName} title={item.name}>
											{item.name}
										</span>
										<span className={itemMeta}>
											{item.quantityReceived} szt.
										</span>
									</span>
								</li>
							))}
						</ul>
					</PopoverPrimitive.Popup>
				</PopoverPrimitive.Positioner>
			</PopoverPrimitive.Portal>
		</PopoverPrimitive.Root>
	);
}
