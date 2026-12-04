export const returnedProductsStyles = {
	cell: 'flex items-center gap-2',
	none: 'text-dim',
	moreTrigger:
		'flex size-12 cursor-pointer items-center justify-center rounded-control border border-line text-sm font-medium text-off tabular-nums transition-colors hover:bg-hover hover:text-main focus-visible:outline-2 focus-visible:outline-brand data-popup-open:bg-hover data-popup-open:text-main motion-reduce:transition-none',
	positioner: 'z-50',
	popup:
		'origin-(--transform-origin) rounded-card border border-line-strong bg-card p-2 shadow-lg transition-[opacity,scale] duration-150 data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-ending-style:scale-[0.96] data-ending-style:opacity-0 motion-reduce:transition-none',
	list: 'flex max-h-80 w-72 flex-col overflow-y-auto',
	listItem: 'flex items-center gap-3 rounded-control p-1.5',
	itemText: 'flex min-w-0 flex-col',
	itemName: 'truncate text-sm text-main',
	itemMeta: 'text-xs text-dim tabular-nums',
	skeleton: 'size-12 rounded-control',
} satisfies Record<string, string>;
