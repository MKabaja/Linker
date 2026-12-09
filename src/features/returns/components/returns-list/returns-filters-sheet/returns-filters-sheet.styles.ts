export const returnsFiltersSheetStyles = {
	trigger: 'relative md:hidden',
	badge:
		'absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-brand text-[0.6875rem] font-semibold text-on-brand tabular-nums',
	content:
		'max-h-[85dvh] rounded-t-panel border-x-0 pb-[max(1rem,env(safe-area-inset-bottom))]',
	header: 'border-b border-line',
	body: 'flex flex-col gap-5 overflow-y-auto px-4 pb-2',
} satisfies Record<string, string>;
