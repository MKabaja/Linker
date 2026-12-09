import { cva } from 'class-variance-authority';

export const returnsDayToolbarStyles = {
	root: '@container border-b border-line px-4 py-3 md:px-6',
	desktopOnly: 'contents max-md:hidden',
	rangeGroup:
		'flex flex-wrap items-center gap-x-3 gap-y-2 max-md:flex-col max-md:items-stretch',
	secondaryLink: 'max-md:flex-1',
	sheetLinks: 'flex gap-2 border-t border-line pt-4',
	actions:
		'ml-auto flex shrink-0 flex-wrap items-center gap-2 @min-[80rem]:col-end-[-1] @min-[80rem]:ml-0 @min-[80rem]:justify-self-end',
} satisfies Record<string, string>;

export const returnsDayToolbarLayoutVariants = cva(
	'flex flex-wrap items-center gap-x-3 gap-y-2 max-md:flex-nowrap max-md:gap-x-2 @min-[80rem]:grid @min-[80rem]:gap-y-3',
	{
		variants: {
			columns: {
				withRefunds:
					'@min-[80rem]:grid-cols-[auto_minmax(11rem,1fr)_auto_auto]',
				withoutRefunds: '@min-[80rem]:grid-cols-[auto_minmax(11rem,1fr)_auto]',
			},
		},
	},
);
