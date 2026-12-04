import { glassSurface } from '../scanner-glass.styles';

export const scannerControlsStyles = {
	topBar:
		'absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]',
	bottomBar:
		'absolute inset-x-0 bottom-0 flex flex-col gap-3 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]',
	actions: 'flex gap-2',
	zoomGroup: 'absolute top-1/2 right-3 flex -translate-y-1/2 flex-col gap-2',
	glassButtonStacked: 'flex-1 flex-col gap-0.5 py-1.5 text-xs',
	statusPill: `${glassSurface} inline-flex min-h-12 min-w-40 items-center justify-between gap-3 px-4 text-sm`,
	statusText: 'inline-flex items-center gap-2',
	visuallyHidden: 'sr-only',
	statusDot: 'size-2 rounded-full bg-success',
} satisfies Record<string, string>;
