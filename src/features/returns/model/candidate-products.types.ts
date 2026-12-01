/** Pozycja zamówienia pokazywana przy kandydacie w skanerze, żeby ocenić dopasowanie po produktach. */
type CandidateProduct = {
	/** Pozycja w zamówieniu, unikalna w jego obrębie. */
	position: number;
	name: string;
	quantity: number;
	ean: string;
	/** Adres zdjęcia z BaseLinkera; bez niego miniatura szuka zdjęcia po EAN. */
	imageUrl?: string;
};

type CandidateProductsResult =
	| { status: 'ok'; products: CandidateProduct[] }
	| { status: 'invalid' };

export type { CandidateProduct, CandidateProductsResult };
