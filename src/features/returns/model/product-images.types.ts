type ProductImageRecord = {
	productId: number;
	ean: string;
	imageUrl: string;
	syncedAt: Date;
};

type ImageUrlByItemId = Record<number, string>;

export type { ImageUrlByItemId, ProductImageRecord };
