import { cva } from 'class-variance-authority';

export const returnsDayTableStyles = {
	wrapper: 'card overflow-x-auto',
	tableElement: 'w-full border-collapse text-sm',
	caption: 'sr-only',
	head: 'border-b border-line',
	bodyRow:
		'group relative cursor-pointer border-t border-line first:border-t-0 hover:bg-hover motion-safe:transition-colors motion-safe:duration-150',
	bodyCell: 'px-4 py-3.5 text-off',
	timeCell: 'whitespace-nowrap tabular-nums',
	rowLink:
		'font-medium text-main outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand',
	interactive: 'relative z-10 inline-flex',
	codeCell: 'whitespace-nowrap',
	productsCell: 'py-2',
	correctionCell: 'whitespace-nowrap',
	refundCell: 'hidden whitespace-nowrap md:table-cell',
	quantityCell: 'whitespace-nowrap tabular-nums',
	noteCell: 'w-full max-w-xs truncate text-dim',
	importMark:
		'inline-flex items-center rounded-md bg-white/5 px-2 py-0.5 text-xs font-medium text-off',
	empty: 'card p-6 text-dim',
} satisfies Record<string, string>;

export const correctionPillVariants = cva(
	'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap',
	{
		variants: {
			state: {
				issued: 'bg-success/15 text-success',
				missing: 'bg-warning/10 text-warning/80',
			},
		},
	},
);

export const returnsDayTableColumnStyles = {
	headerCell: 'p-0 text-left align-middle font-normal',
	headerButton:
		'group/header inline-flex w-full items-center gap-1.5 px-4 py-3 text-sm whitespace-nowrap text-dim outline-none transition-colors hover:text-main focus-visible:text-main focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand',
	headerIcon:
		'size-3.5 shrink-0 text-faint transition-colors group-hover/header:text-dim',
	collapsedHeaderCell:
		'w-px bg-white/[0.015] [&>button]:gap-1 [&>button]:px-2.5 [&>button]:text-off',
	collapsedHeaderIcon: 'text-brand group-hover/header:text-brand-hover',
	collapsedLabel: 'text-xs',
	collapsedCell: 'w-px bg-white/[0.015] px-2.5',
	collapsedContent:
		'max-w-14 overflow-hidden whitespace-nowrap opacity-70 mask-r-from-40% mask-r-to-100%',
} satisfies Record<string, string>;

export const returnsDayTableSkeletonStyles = {
	row: 'border-t border-line p-4 first:border-t-0',
} satisfies Record<string, string>;
