import { cva } from 'class-variance-authority';

export const scannerCandidatesSheetStyles = {
	candidatesContent:
		'max-h-[62dvh] overflow-y-auto border-white/20 bg-card/90 text-main backdrop-blur-md',
	candidateCard:
		'flex flex-col gap-2 rounded-card border border-line-strong bg-field p-3',
	candidateReasons: 'text-sm text-off',
	weakNote:
		'flex items-start gap-1.5 rounded-md bg-warning/15 px-2 py-1 text-sm font-medium text-warning',
	weakNoteIcon: 'mt-0.5 size-4 shrink-0',
	candidateActions: 'flex items-center gap-2',
	productsToggle:
		'group inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-control border border-line-strong bg-active px-3 text-sm font-medium text-main outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand',
	productsToggleIcon:
		'size-4 transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none',
	pickButton:
		'inline-flex min-h-11 flex-1 items-center justify-center rounded-control bg-accent px-3 text-sm font-medium text-white outline-none hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-white',
	productList:
		'flex max-h-44 flex-col divide-y divide-line overflow-y-auto rounded-control border border-line',
	productRow: 'flex items-center gap-3 px-2 py-1.5',
	productName: 'line-clamp-2 flex-1 text-sm text-off',
	productQuantity: 'shrink-0 text-sm font-semibold text-main tabular-nums',
	productSkeleton: 'h-14 rounded-control',
	productsNote: 'flex items-center justify-between gap-2 text-sm text-dim',
	productsRetry:
		'rounded-control px-2 py-1 text-sm font-medium text-brand outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand',
} satisfies Record<string, string>;

export const confidenceBadgeVariants = cva(
	'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-sm font-semibold tabular-nums',
	{
		variants: {
			level: {
				high: 'bg-success/15 text-success',
				medium: 'bg-warning/15 text-warning',
				low: 'bg-danger/15 text-danger',
			},
		},
	},
);
