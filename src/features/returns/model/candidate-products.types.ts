type CandidateProduct = {
	position: number;
	name: string;
	quantity: number;
	ean: string;
	imageUrl?: string;
};

type CandidateProductsResult =
	| { status: 'ok'; products: CandidateProduct[] }
	| { status: 'invalid' };

export type { CandidateProduct, CandidateProductsResult };
