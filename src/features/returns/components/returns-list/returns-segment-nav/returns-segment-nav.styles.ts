import { cva } from 'class-variance-authority';

export const returnsSegmentNavStyles = {
	root: 'flex items-center gap-3 max-md:flex-col max-md:items-stretch max-md:gap-1.5',
	label: 'section-label',
	segments:
		'inline-flex items-center rounded-control border border-line-strong bg-field p-0.5 max-md:flex',
	option: 'relative inline-flex max-md:flex-1',
	indicator:
		'absolute inset-0 rounded-md bg-active shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_1px_2px_rgb(0_0_0/0.4)]',
} satisfies Record<string, string>;

export const returnsSegmentNavOptionVariants = cva(
	'relative z-10 inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap max-md:h-10 max-md:flex-1 rounded-md px-3 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-brand/20 motion-safe:active:scale-[0.98]',
	{
		variants: {
			isActive: {
				true: 'text-main',
				false: 'text-dim hover:text-main',
			},
		},
	},
);
