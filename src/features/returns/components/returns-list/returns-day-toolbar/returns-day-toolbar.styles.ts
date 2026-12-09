import { cva } from 'class-variance-authority';

export const returnsDayToolbarStyles = {
	root: '@container border-b border-line px-4 py-3 md:px-6',
	rangeGroup: 'flex flex-wrap items-center gap-x-3 gap-y-2',
	actions:
		'ml-auto flex flex-wrap items-center gap-2 @min-[80rem]:col-end-[-1] @min-[80rem]:ml-0 @min-[80rem]:justify-self-end',
} satisfies Record<string, string>;

export const returnsDayToolbarLayoutVariants = cva(
	'flex flex-wrap items-center gap-x-3 gap-y-2 @min-[80rem]:grid @min-[80rem]:gap-y-3',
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
