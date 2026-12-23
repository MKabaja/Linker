import { describe, expect, it } from 'vitest';
import { markReadAsNew } from '@/features/returns/components/returns-scanner/scan-log/scan-event-buffer';

describe('markReadAsNew', () => {
	it('pomija powtórzony tekst z tego samego źródła, ignorując spacje i wielkość liter', () => {
		const seen = new Set<string>();
		const read = { kind: 'package', source: 'rapid', text: 'A0066 RM3O6' };

		expect(markReadAsNew(seen, read)).toBe(true);
		expect(markReadAsNew(seen, { ...read, text: ' a0066  rm3o6 ' })).toBe(
			false,
		);
	});

	it('uznaje ten sam tekst z innego źródła za nowy odczyt', () => {
		const seen = new Set<string>();

		markReadAsNew(seen, { kind: 'package', source: 'rapid', text: '6209' });

		expect(
			markReadAsNew(seen, {
				kind: 'package',
				source: 'code',
				text: '6209',
			}),
		).toBe(true);
		expect(
			markReadAsNew(seen, {
				kind: 'orderId',
				source: 'rapid',
				text: '6209',
			}),
		).toBe(true);
	});
});
