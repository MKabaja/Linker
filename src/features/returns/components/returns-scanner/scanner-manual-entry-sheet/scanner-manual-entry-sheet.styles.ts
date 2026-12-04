export const scannerManualEntrySheetStyles = {
	form: 'flex flex-col gap-3 px-4 pb-4',
	input: 'h-12 flex-1 bg-field text-base',
	inputRow: 'flex items-center gap-2',
	modeToggle:
		'inline-flex h-12 min-w-14 items-center justify-center rounded-control border border-line-strong bg-field px-3 text-sm font-medium text-off outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand aria-pressed:border-brand aria-pressed:text-main',
	note: 'text-sm text-off',
	submit:
		'inline-flex min-h-12 items-center justify-center rounded-control bg-accent px-4 text-sm font-medium text-white outline-none hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50',
	secondaryAction:
		'inline-flex min-h-12 items-center justify-center rounded-control border border-line-strong bg-field px-4 text-sm font-medium text-off outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand',
} satisfies Record<string, string>;
