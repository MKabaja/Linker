export const scannerSheetStyles = {
	content:
		'max-h-[85dvh] overflow-y-auto border-white/20 bg-card/90 text-main backdrop-blur-md',
	list: 'flex flex-col gap-2 px-4 pb-4',
	candidate:
		'flex w-full flex-col gap-1 rounded-card border border-line-strong bg-field p-3 text-left outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand',
	candidateHeader: 'flex items-baseline justify-between gap-3',
	candidateId: 'text-lg font-bold',
	candidateBits: 'text-sm text-dim',
	candidateMeta: 'text-sm text-off',
	candidateNumberRow:
		'flex flex-wrap items-center gap-2 font-mono text-sm text-off',
} satisfies Record<string, string>;
