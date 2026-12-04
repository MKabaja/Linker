export const glassSurface =
	'rounded-control border border-white/20 bg-white/10 text-main backdrop-blur-md';

export const scannerGlassStyles = {
	glassButton: `${glassSurface} inline-flex min-h-12 min-w-12 items-center justify-center gap-2 px-4 text-sm font-medium transition-colors outline-none hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-brand active:bg-white/25 aria-pressed:border-brand aria-pressed:bg-brand/50 disabled:opacity-40`,
	glassButtonAccent:
		'border-accent bg-accent text-white hover:bg-accent-hover active:bg-accent-hover',
} satisfies Record<string, string>;
