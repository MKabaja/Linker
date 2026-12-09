import { cva } from 'class-variance-authority';

export const returnsSegmentNavStyles = {
	root: 'flex items-center gap-3 max-md:flex-col max-md:items-stretch max-md:gap-1.5',
	label: 'section-label',
	segments:
		'inline-flex items-center rounded-control border border-line-strong bg-field p-0.5 max-md:flex',
} satisfies Record<string, string>;

export const returnsSegmentNavOptionVariants = cva(
	'inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap max-md:h-10 max-md:flex-1 rounded-md px-3 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-brand/20 motion-safe:active:scale-[0.98]',
	{
		variants: {
			isActive: {
				true: 'bg-active text-main',
				false: 'text-dim hover:text-main',
			},
		},
	},
);
