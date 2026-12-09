import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
	"group/button inline-flex shrink-0 items-center rounded-control justify-center border bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px motion-safe:active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				default:
					'border-line-strong bg-active text-main hover:bg-[#2e2f36] active:bg-[#34353d]',
				accent:
					"relative isolate overflow-hidden border-transparent accent-surface text-main shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_8px_20px_-8px_rgb(240_138_93/0.5),0_4px_14px_-6px_rgb(123_140_246/0.45),inset_0_1px_0_rgb(255_255_255/0.1)] before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:-z-10 before:w-1/3 before:-translate-x-full before:-skew-x-12 before:bg-linear-to-r before:from-transparent before:via-white/20 before:to-transparent before:content-[''] motion-safe:before:animate-shine hover:accent-surface-hover hover:shadow-[0_0_0_1px_rgb(0_0_0/0.5),0_10px_28px_-8px_rgb(240_138_93/0.65),0_6px_20px_-6px_rgb(123_140_246/0.6),inset_0_1px_0_rgb(255_255_255/0.14)] motion-safe:hover:-translate-y-px [&_svg]:text-brand-orange",
				outline:
					'border-line-strong bg-transparent text-main hover:bg-hover aria-expanded:bg-hover',
				secondary:
					'border-transparent bg-secondary text-secondary-foreground hover:bg-hover aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
				ghost:
					'border-transparent text-off hover:bg-hover hover:text-main aria-expanded:bg-hover aria-expanded:text-main',
				destructive:
					'border-transparent bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
				link: 'border-transparent text-brand underline-offset-4 hover:underline',
			},
			size: {
				default:
					'h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
				xs: "h-6 gap-1 rounded-md px-2 text-xs has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
				sm: 'h-8 gap-1 px-2.5 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5',
				lg: 'h-10 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
				icon: 'size-9',
				'icon-xs': "size-6 [&_svg:not([class*='size-'])]:size-3",
				'icon-sm': 'size-8',
				'icon-lg': 'size-10',
			},
		},
		defaultVariants: {
			variant: 'default',
			size: 'default',
		},
	},
);
