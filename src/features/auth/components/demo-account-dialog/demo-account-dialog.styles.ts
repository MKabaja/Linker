const demoAccountDialogStyles = {
	overlay:
		'fixed inset-0 z-50 bg-black/50 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-sm',
	popup:
		'fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-1/2 flex-col gap-4 rounded-card border border-line-strong bg-card p-6 text-sm text-off shadow-lg transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0',
	title: 'text-base font-semibold text-main',
	description: 'text-sm text-off',
	credentials:
		'grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-control border border-line bg-field p-4',
	credentialLabel: 'text-dim',
	credentialValue: 'font-mono text-xs break-all text-main select-all',
	guide: 'flex flex-col gap-2',
	guideTitle: 'text-sm font-medium text-main',
	steps:
		'flex list-decimal flex-col gap-1 pl-5 text-sm text-off marker:text-dim',
	hint: 'text-sm text-dim',
	link: 'text-brand underline underline-offset-4 hover:text-brand-hover',
	actions: 'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
} satisfies Record<string, string>;

export { demoAccountDialogStyles };
