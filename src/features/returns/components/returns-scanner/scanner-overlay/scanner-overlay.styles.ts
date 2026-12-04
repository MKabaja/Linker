export const scannerOverlayStyles = {
	overlay: 'pointer-events-none absolute inset-0',
	box: 'absolute border-2 transition-[left,top,width,height] duration-200',
	reticle:
		'absolute border-2 border-dashed transition-[left,top,width,height] duration-200',
	tapMarker:
		'absolute size-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-brand bg-brand/15 shadow-[0_0_0_2px_rgb(0_0_0/0.35)]',
} satisfies Record<string, string>;

export const boxStyleByTraceState = {
	reading: 'border-white/70',
	'checked-none': 'border-dim',
	candidates: 'border-warning',
	hit: 'border-success',
} satisfies Record<string, string>;
