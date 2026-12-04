import { glassSurface } from '../scanner-glass.styles';

export const scannerTraceListStyles = {
	glassPanel: `${glassSurface} p-3`,
	traceList: 'flex flex-col gap-0.5 p-2 text-[11px] leading-tight',
	traceItem: 'flex items-center justify-between gap-2',
	traceText: 'truncate',
} satisfies Record<string, string>;
