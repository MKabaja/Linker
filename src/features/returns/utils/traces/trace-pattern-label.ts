import type { TraceQuery } from '@/features/returns/model/scanning/traces.types';
import { patternToString } from '@/features/returns/utils/matching/pattern-parser';
import { formatPhoneMask } from '@/features/returns/utils/traces/trace-format';

/**
 * Np. `7320___83` (dziura to `_`, alternatywy w `[]`), `ko* dr*` dla imienia.
 */
function toTracePatternLabel(query: TraceQuery): string {
	if (query.kind === 'name') {
		return query.prefixes.map((prefix) => `${prefix}*`).join(' ');
	}
	if (query.kind === 'phone') {
		return formatPhoneMask(query);
	}
	return patternToString(query.pattern);
}

export { toTracePatternLabel };
