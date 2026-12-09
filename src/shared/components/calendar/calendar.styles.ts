import { cva } from 'class-variance-authority';

export const calendarStyles = {
	root: 'flex flex-col gap-3',
	header: 'flex items-center justify-between gap-2',
	monthLabel: 'text-base font-semibold text-main first-letter:uppercase',
	grid: 'w-full border-collapse',
	weekday: 'pb-2 text-center text-xs font-normal text-dim',
	cell: 'p-0.5 text-center',
} satisfies Record<string, string>;

export const calendarDayVariants = cva(
	'inline-flex size-10 items-center justify-center rounded-control text-sm tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-brand/40 disabled:pointer-events-none disabled:text-faint',
	{
		variants: {
			state: {
				selected:
					'bg-brand font-semibold text-on-brand shadow-[0_0_16px_rgb(123_140_246/0.35)]',
				today:
					'font-semibold text-brand ring-1 ring-brand/40 ring-inset hover:bg-hover',
				regular: 'text-off hover:bg-hover hover:text-main',
			},
		},
	},
);
