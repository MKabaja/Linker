type PatternSlot = string;

type Pattern = PatternSlot[];

type AnchoredMask = { prefix: string; suffix: string };

type TraceKind =
	| 'package'
	| 'orderId'
	| 'externalId'
	| 'phone'
	| 'name'
	| 'postcode'
	| 'returnReference';

type NumberTraceKind = Exclude<TraceKind, 'phone' | 'name'>;

type TraceSource = 'code' | 'rapid' | 'tess-digits' | 'tess-general' | 'manual';

type NumberTraceQuery = {
	id: string;
	kind: NumberTraceKind;
	pattern: Pattern;
	isSingleOcrRead?: boolean;
};

type PhoneTraceQuery = {
	id: string;
	kind: 'phone';
	pattern: Pattern | null;
	anchored: AnchoredMask | null;
};

type NameTraceQuery = { id: string; kind: 'name'; prefixes: string[] };

type TraceQuery = NumberTraceQuery | PhoneTraceQuery | NameTraceQuery;

type TraceState = 'reading' | 'checked-none' | 'candidates' | 'hit';

type Rect = { x: number; y: number; width: number; height: number };

type RawRead = {
	kind: TraceKind;
	source: TraceSource;
	text: string;
	bbox?: Rect;
	query: TraceQuery;
};

type TraceEntry = {
	id: string;
	kind: TraceKind;
	display: string;
	sources: TraceSource[];
	votes: number;
	state: TraceState;
	version: number;
	bbox?: Rect;
	seenAt: number;
	query: TraceQuery;
};

export type {
	AnchoredMask,
	NameTraceQuery,
	NumberTraceKind,
	NumberTraceQuery,
	Pattern,
	PatternSlot,
	PhoneTraceQuery,
	RawRead,
	Rect,
	TraceEntry,
	TraceKind,
	TraceQuery,
	TraceSource,
	TraceState,
};
