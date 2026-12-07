import { describe, expect, it } from 'vitest';
import {
	buildReadEvents,
	buildTraceStateEvents,
} from '@/features/returns/components/returns-scanner/scan-log/scan-events';
import type {
	RawRead,
	TraceEntry,
} from '@/features/returns/model/scanning/traces.types';
import { KOZACKA_SHOP } from '@/features/returns/utils/matching/__tests__/fixtures.test-helper';
import {
	parseNumberRead,
	parsePhoneMask,
} from '@/features/returns/utils/matching/pattern-parser';

function makePackageRead(text: string): RawRead {
	return {
		kind: 'package',
		source: 'rapid',
		text,
		query: { id: '', kind: 'package', pattern: parseNumberRead(text) },
	};
}

function makeEntry(state: TraceEntry['state'], version: number): TraceEntry {
	const read = makePackageRead('620999648845787530634222');
	return {
		id: 't1',
		kind: 'package',
		display: 'Numer 6209…4222',
		sources: ['rapid'],
		votes: 1,
		state,
		version,
		seenAt: 0,
		query: read.query,
	};
}

describe('buildReadEvents', () => {
	it('zapisuje nowy odczyt raz, a powtórkę pomija', () => {
		const seen = new Set<string>();
		const read = makePackageRead('620999648845787530634222');

		const first = buildReadEvents([read], seen, KOZACKA_SHOP);
		const second = buildReadEvents([read], seen, KOZACKA_SHOP);

		expect(first).toEqual([
			expect.objectContaining({
				type: 'scan.read',
				kind: 'package',
				source: 'rapid',
				pattern: '620999648845787530634222',
				text: '620999648845787530634222',
			}),
		]);
		expect(second).toEqual([]);

		const [shopEvent] = buildReadEvents(
			[
				{
					kind: 'phone',
					source: 'rapid',
					text: '880729093',
					query: { id: '', kind: 'phone', ...parsePhoneMask('880729093') },
				},
			],
			new Set<string>(),
			KOZACKA_SHOP,
		);
		expect(shopEvent).toMatchObject({
			type: 'scan.trace-rejected',
			reason: 'shop',
		});

		const [longEvent] = buildReadEvents(
			[makePackageRead('6'.repeat(400))],
			new Set<string>(),
			KOZACKA_SHOP,
		);
		expect(longEvent).toMatchObject({ type: 'scan.read' });
		expect(longEvent).toHaveProperty('text', '6'.repeat(300));
		expect(longEvent).toHaveProperty('pattern', '6'.repeat(80));
	});
});

describe('buildTraceStateEvents', () => {
	it('zgłasza tylko zmianę stanu albo wersji tropu', () => {
		const lastLogged = new Map<string, string>();

		const first = buildTraceStateEvents([makeEntry('reading', 1)], lastLogged);
		const repeated = buildTraceStateEvents(
			[makeEntry('reading', 1)],
			lastLogged,
		);
		const changed = buildTraceStateEvents([makeEntry('hit', 1)], lastLogged);
		const newVersion = buildTraceStateEvents([makeEntry('hit', 2)], lastLogged);

		expect(first).toHaveLength(1);
		expect(repeated).toEqual([]);
		expect(changed).toEqual([
			expect.objectContaining({ type: 'scan.trace-state', state: 'hit' }),
		]);
		expect(newVersion).toEqual([
			expect.objectContaining({ type: 'scan.trace-state', version: 2 }),
		]);
	});
});
