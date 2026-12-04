import { glassSurface } from './scanner-glass.styles';

export const returnsScannerStyles = {
	root: 'fixed inset-0 z-40 overflow-hidden bg-black text-main select-none',
	video: 'absolute inset-0 size-full object-cover',
	centerNotice: `${glassSurface} absolute inset-x-4 top-1/3 flex flex-col items-center gap-3 p-4 text-center`,
} satisfies Record<string, string>;
