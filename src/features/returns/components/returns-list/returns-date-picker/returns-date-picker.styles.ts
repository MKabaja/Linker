export const returnsDatePickerStyles = {
	triggerIcon: 'size-3.5',
	overlay:
		'fixed inset-0 z-50 bg-black/50 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-sm',
	popup:
		'fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-[22rem] -translate-1/2 flex-col gap-4 rounded-panel border border-line-strong bg-card bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgb(123_140_246/0.08),transparent)] p-4 shadow-2xl shadow-black/60 transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none',
	heading: 'flex flex-col gap-1',
	title: 'text-sm text-dim',
	description: 'sr-only',
	footer: 'flex items-center justify-between gap-2 border-t border-line pt-3',
} satisfies Record<string, string>;
