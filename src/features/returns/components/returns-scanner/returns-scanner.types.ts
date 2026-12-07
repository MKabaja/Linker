import type { CreateReturnResult } from '@/features/returns/model/returns/returns.types';

type Phase =
	| { kind: 'scanning' }
	| { kind: 'saving'; orderId: number }
	| { kind: 'failed'; message: string };

type Panel = 'none' | 'manual' | 'candidates' | 'typed' | 'pending';

type SaveResult =
	| CreateReturnResult
	| { status: 'invalid' }
	| { status: 'timeout' };

export type { Panel, Phase, SaveResult };
