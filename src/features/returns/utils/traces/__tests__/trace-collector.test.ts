import { describe, expect, it } from 'vitest';
import type { TraceEntry } from '@/features/returns/model/scanning/traces.types';
import {
	KOZACKA_SHOP,
	SCORING_OPTIONS,
} from '@/features/returns/testing/scoring.constants';
import {
	generateOrders,
	makeOrder,
} from '@/features/returns/utils/matching/__tests__/fixtures.test-helper';
import { scoreOrders } from '@/features/returns/utils/matching/order-scorer';
import { patternToString } from '@/features/returns/utils/matching/pattern-parser';
import { createOcrResponse } from '@/features/returns/utils/ocr/__tests__/ocr.test-helper';
import {
	readFromBarcode,
	readsFromOcr,
} from '@/features/returns/utils/reading/read-classifier';
import { createTraceCollector } from '@/features/returns/utils/traces/trace-collector';
import { createRandom } from '@/shared/lib/random-sequence-generator';

function readDigits(engine: string, text: string) {
	return readsFromOcr(createOcrResponse([[engine, text]]), KOZACKA_SHOP);
}

function patternTextOf({ query }: TraceEntry): string {
	return query.kind === 'name' ? '' : patternToString(query.pattern ?? []);
}

describe('createTraceCollector', () => {
	it('głosowanie z 3 odczytów naprawia cyfrę', () => {
		const collector = createTraceCollector({ shop: KOZACKA_SHOP });
		collector.addReads(readDigits('tess-digits', '620999669161234567890156'));
		collector.addReads(readDigits('tess-general', '620999669161234567890166'));
		const changed = collector.addReads(
			readDigits('tess-digits', '620999669161234567890166'),
		);

		const entries = collector.entries();
		expect(entries).toHaveLength(1);
		expect(entries[0].votes).toBe(3);
		expect(patternTextOf(entries[0])).toBe('620999669161234567890166');
		expect(changed, 'zmiana wzorca zgłoszona').toHaveLength(1);
	});

	it('remis daje alternatywy w slocie', () => {
		const collector = createTraceCollector({ shop: KOZACKA_SHOP });
		collector.addReads(readDigits('tess-digits', '620999669161234567890156'));
		collector.addReads(readDigits('tess-digits', '620999669161234567890166'));

		expect(patternTextOf(collector.entries()[0])).toBe(
			'6209996691612345678901[56]6',
		);
	});

	it('pojedynczy odczyt OCR krótkiego numeru czeka na drugi głos', () => {
		const collector = createTraceCollector({ shop: KOZACKA_SHOP });
		collector.addReads(readDigits('tess-general', 'Zam. 312345678'));
		expect(collector.queries()).toHaveLength(0);

		collector.addReads(readDigits('tess-digits', '312345678'));
		expect(collector.queries()).toHaveLength(1);
	});

	it('sprawdzony trop nie wymusza ponownego szukania, zmiana wzorca — tak', () => {
		const orders = generateOrders(2_000);
		const collector = createTraceCollector({ shop: KOZACKA_SHOP });
		collector.addReads(readDigits('tess-digits', '999999999999999999999991'));
		expect(collector.needsSearch()).toBe(true);

		collector.markResult(
			scoreOrders(collector.queries(), orders, SCORING_OPTIONS),
		);
		expect(collector.entries()[0].state).toBe('checked-none');
		expect(collector.needsSearch()).toBe(false);

		collector.addReads(readDigits('tess-digits', '999999999999999999999991'));
		expect(
			collector.needsSearch(),
			'ten sam wzorzec — bez ponownego szukania',
		).toBe(false);

		collector.addReads(readDigits('tess-digits', '999999999999999999999992'));
		collector.addReads(readDigits('tess-digits', '999999999999999999999992'));
		expect(collector.needsSearch(), 'wzorzec się zmienił').toBe(true);
		expect(collector.entries()[0].state).toBe('reading');
	});

	it('numer paczki z jednego odczytu OCR po kandydatach czeka na drugi zgodny głos', () => {
		const number = '620999669161234567890166';
		const orders = [
			...generateOrders(2_000),
			makeOrder({ orderId: 399_000_001, packageNumbers: [number] }),
		];
		const collector = createTraceCollector({ shop: KOZACKA_SHOP });
		collector.addReads(readDigits('rapid', `${number.slice(0, -1)}4`));
		const [single] = collector.queries();
		expect(single).toMatchObject({ kind: 'package', isSingleOcrRead: true });

		collector.markResult(
			scoreOrders(collector.queries(), orders, SCORING_OPTIONS),
		);
		expect(collector.entries()[0].state).toBe('candidates');

		collector.addReads(readDigits('rapid', `${number.slice(0, -1)}4`));
		expect(collector.needsSearch(), 'drugi głos — ponowne szukanie').toBe(true);
		expect(collector.queries()[0]).not.toHaveProperty('isSingleOcrRead');
	});

	it('trafienie oznacza trop jako hit', () => {
		const orders = [
			...generateOrders(2_000),
			makeOrder({
				orderId: 399_000_001,
				packageNumbers: ['620999669161234567890166'],
			}),
		];
		const collector = createTraceCollector({ shop: KOZACKA_SHOP });
		const read = readFromBarcode(
			'620999669161234567890166',
			undefined,
			KOZACKA_SHOP,
		);
		expect(read).not.toBeNull();
		collector.addReads(read ? [read] : []);

		collector.markResult(
			scoreOrders(collector.queries(), orders, SCORING_OPTIONS),
		);

		const [entry] = collector.entries();
		expect(entry.state).toBe('hit');

		const otherCollector = createTraceCollector({ shop: KOZACKA_SHOP });
		otherCollector.addReads(read ? [read] : []);
		otherCollector.markResult(
			scoreOrders(
				otherCollector.queries(),
				generateOrders(2_000),
				SCORING_OPTIONS,
			),
		);
		expect(otherCollector.entries()[0].state).toBe('checked-none');
	});

	it('limit liczby tropów', () => {
		const collector = createTraceCollector({ shop: KOZACKA_SHOP });
		const barcode = readFromBarcode(
			'620999669161234567890166',
			undefined,
			KOZACKA_SHOP,
		);
		expect(barcode).not.toBeNull();
		collector.addReads(barcode ? [barcode] : []);
		const random = createRandom(1);
		for (let index = 0; index < 60; index++) {
			const number = Array.from({ length: 16 }, () =>
				Math.floor(random() * 10),
			).join('');
			collector.addReads(readDigits('tess-digits', number));
		}

		const entries = collector.entries();
		expect(entries).toHaveLength(40);
		expect(entries.map(patternTextOf)).toContain('620999669161234567890166');
	});
});
