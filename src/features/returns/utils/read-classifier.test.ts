import { describe, expect, it } from 'vitest';
import type { RawRead } from '@/features/returns/model/traces.types';
import { detectCarrier } from '@/features/returns/utils/carrier';
import {
	KOZACKA_SHOP,
	LABEL_CODES,
} from '@/features/returns/utils/fixtures.test-helper';
import { createOcrResponse } from '@/features/returns/utils/ocr.test-helper';
import { patternToString } from '@/features/returns/utils/pattern-parser';
import {
	readFromBarcode,
	readsFromManual,
	readsFromOcr,
} from '@/features/returns/utils/read-classifier';

const BOX = { x: 0, y: 0, width: 10, height: 10 };

describe('klasyfikacja odczytów', () => {
	it('rozpoznaje numer paczki, order_id, telefon, maski i kod pocztowy; pomija sklep', () => {
		const reads = readsFromOcr(
			createOcrResponse([
				['tess-digits', '6209 9966 9161 2345 6789 0166'],
				['tess-general', 'Zam. 312345678'],
				['tess-general', 'Tel. 7320***83'],
				['tess-general', 'Odbiorca: m*** ka***'],
				['tess-general', '31-123 Miasto'],
				['tess-general', 'Drogeria, 32-432 Pcim 720'],
				['tess-general', 'tel. 500 10 90 93'],
				['tess-general', 'ID 1234X567890'],
			]),
			KOZACKA_SHOP,
		);

		expect(reads.map((read) => `${read.kind}:${read.source}`)).toEqual([
			'package:tess-digits',
			'orderId:tess-general',
			'phone:tess-general',
			'name:tess-general',
			'postcode:tess-general',
			'externalId:tess-general',
		]);
	});

	it('słowa z PSM 11 sklejane w wiersz; grupy cyfr z tess-digits w jeden numer', () => {
		const reads = readsFromOcr(
			createOcrResponse([
				['tess-general', 'm***', { x: 100, y: 200, width: 40, height: 20 }],
				['tess-general', 'ka***', { x: 150, y: 202, width: 50, height: 20 }],
				[
					'tess-general',
					'7320***83',
					{ x: 100, y: 300, width: 90, height: 20 },
				],
				[
					'tess-digits',
					'6209 9966 9161 2345 6789 0166',
					{ x: 0, y: 500, width: 400, height: 30 },
				],
				[
					'tess-digits',
					'6209 9966 9102 3330 0501 5096',
					{ x: 0, y: 600, width: 400, height: 30 },
				],
			]),
			KOZACKA_SHOP,
		);

		expect(reads.map((read) => read.kind)).toEqual([
			'package',
			'name',
			'phone',
		]);
		const name = reads.find((read) => read.kind === 'name');
		expect(name?.query.kind === 'name' && name.query.prefixes).toEqual([
			'm',
			'ka',
		]);
		expect(name?.bbox).toEqual({ x: 100, y: 200, width: 100, height: 22 });
		const packageQuery = reads[0].query;
		expect(
			packageQuery.kind === 'package' && patternToString(packageQuery.pattern),
		).toBe('620999669161234567890166');
	});

	it('numer zwrotny InPost z kodu nie jest tropem, ale przewoźnik jest rozpoznany', () => {
		expect(
			readFromBarcode('620999669102333123456789', undefined, KOZACKA_SHOP),
		).toBeNull();
		expect(detectCarrier('620999669102333123456789')).toBe('inpost-zwrot');
		expect(
			readFromBarcode('620999669161234567890166', BOX, KOZACKA_SHOP)?.kind,
		).toBe('package');
		expect(detectCarrier('1012345678901U')).toBe('dpd');
	});

	it('cyfra przed literami nie zaczyna maski imienia (12a*** to nie prefiks a)', () => {
		const reads = readsFromOcr(
			createOcrResponse([['rapid', 'ZI*** GÓ*** 12a***']]),
			KOZACKA_SHOP,
		);

		expect(
			reads.map((read) => read.query.kind === 'name' && read.query.prefixes),
		).toEqual([['zi', 'go']]);
	});

	it.each([
		'15.10 cm x 37.10 cm x 30.50 cm',
		'15,10 cm x 37,10 cm x 30,50 cm 1.00 kg',
		'15x37x30',
		'24.11.2026 12:45',
		'2026-11-24 12:45:10',
		'24-11-2026',
		'54P',
		'PL/KR4',
	])('wymiary, waga, data, godzina i rejon %s nie dają tropu', (text) => {
		expect(
			readsFromOcr(createOcrResponse([['rapid', text]]), KOZACKA_SHOP),
		).toEqual([]);
	});

	it.each([
		'Paczki: 620999669161234567890166 24.11.2026',
		'Paczki: 620999669161234567890166 15.10',
		'Paczki: 620999669161234567890166 12:45',
	])('data lub godzina obok numeru nie dokleja się do niego: %s', (text) => {
		const reads = readsFromOcr(
			createOcrResponse([['rapid', text]]),
			KOZACKA_SHOP,
		);

		expect(
			reads.map(
				(read) =>
					read.query.kind === 'package' && patternToString(read.query.pattern),
			),
		).toEqual(['620999669161234567890166']);
	});

	it('ręczne wpisanie', () => {
		const reads = readsFromManual('312345678, 7320***83', KOZACKA_SHOP);

		expect(reads.map((read) => read.kind)).toEqual(['orderId', 'phone']);
		expect(reads.every((read) => read.source === 'manual')).toBe(true);
	});
});

function describeReads(reads: RawRead[]): string[] {
	return reads.map((read) =>
		read.query.kind === 'name'
			? `name:${read.query.prefixes.join(' ')}`
			: read.query.kind === 'phone'
				? `phone:${patternToString(read.query.pattern ?? [])}`
				: `${read.query.kind}:${patternToString(read.query.pattern)}`,
	);
}

describe('etykiety z 27.11.2026', () => {
	it.each([
		['ZDN do LP: A0065KB9D7, Chem', 'package:A0065KB9D7'],
		['Kod A0065KB9D7', 'package:A0065KB9D7'],
		['ZDN do LP: A0066RM3O6. Chem', 'package:A0066RM3[0O]6'],
		['LP: A0O66RM306', 'package:A0066RM3[0O]6'],
		['AOO66RM3O6', 'package:A0066RM3[0O]6'],
	])('numer Allegro One z tekstu %s', (text, expected) => {
		const reads = readsFromOcr(
			createOcrResponse([['rapid', text]]),
			KOZACKA_SHOP,
		);

		expect(describeReads(reads)).toEqual([expected]);
	});

	it('pełny kod DPD z kodu kreskowego daje sam numer paczki', () => {
		const read = readFromBarcode(LABEL_CODES.dpdFull[0], BOX, KOZACKA_SHOP);

		expect(read && describeReads([read])).toEqual([
			`package:${LABEL_CODES.dpdParcel[0]}`,
		]);
	});

	it('pełny kod DPD przeczytany przez OCR też daje sam numer paczki', () => {
		const reads = readsFromOcr(
			createOcrResponse([['rapid', '10324321055932027487U101616']]),
			KOZACKA_SHOP,
		);

		expect(describeReads(reads)).toEqual([
			`package:${LABEL_CODES.dpdParcel[1]}`,
		]);
	});

	it.each([
		LABEL_CODES.inpostAllegroReturn,
		LABEL_CODES.inpost[0],
		LABEL_CODES.orlen,
		LABEL_CODES.dhl[0],
		LABEL_CODES.dhl[1],
	])('kod %s jest tropem paczki', (code) => {
		expect(readFromBarcode(code, BOX, KOZACKA_SHOP)?.kind).toBe('package');
	});

	it('kod zwrotu Allegro z tekstu to trop returnReference', () => {
		const reads = readsFromOcr(
			createOcrResponse([['rapid', LABEL_CODES.returnReferenceText]]),
			KOZACKA_SHOP,
		);

		expect(describeReads(reads)).toEqual(['returnReference:NZ5J/2026']);
	});

	it.each(['Faktura 1234/2026', 'nz5j/2026'])(
		'%s nie jest kodem zwrotu',
		(text) => {
			const reads = readsFromOcr(
				createOcrResponse([['rapid', text]]),
				KOZACKA_SHOP,
			);

			expect(reads.some((read) => read.kind === 'returnReference')).toBe(false);
		},
	);
});

describe('telefony z kierunkowym i wpis ręczny', () => {
	function describeReads(reads: RawRead[]): string[] {
		return reads.map((read) =>
			read.query.kind === 'name'
				? `name:${read.query.prefixes.join(' ')}`
				: `${read.kind}:${read.query.kind === 'phone' ? (read.query.pattern?.join('') ?? '') : ''}`,
		);
	}

	it.each([
		['+420 721 211 918', 'phone:721211918'],
		['420721211918', 'phone:721211918'],
		['+421 905 123 456', 'phone:905123456'],
		['+49 151 23456789', 'phone:123456789'],
		['0049 151 23456789', 'phone:123456789'],
		['+48 600 100 200', 'phone:600100200'],
		['48600100200', 'phone:600100200'],
	])('%s to telefon', (text, expected) => {
		expect(
			describeReads(
				readsFromOcr(createOcrResponse([['rapid', text]]), KOZACKA_SHOP),
			),
		).toEqual([expected]);
	});

	it('długi numer paczki bez kierunkowego zostaje paczką', () => {
		expect(
			describeReads(
				readsFromOcr(
					createOcrResponse([['rapid', '491512345678901']]),
					KOZACKA_SHOP,
				),
			),
		).toEqual(['package:']);
	});

	it.each([
		['Jan Kowalski', 'name:jan kowalski'],
		['Patrik Lačina', 'name:patrik lacina'],
		['nowak', 'name:nowak'],
	])('wpisane %s to imię i nazwisko', (text, expected) => {
		expect(describeReads(readsFromManual(text, KOZACKA_SHOP))).toEqual([
			expected,
		]);
	});

	it('wpisany kod Allegro A00… to numer paczki', () => {
		expect(describeReads(readsFromManual('A0065KB9D7', KOZACKA_SHOP))).toEqual([
			'package:',
		]);
	});

	it('wpisany telefon z kierunkowym to telefon', () => {
		expect(
			describeReads(readsFromManual('+420 608 191 897', KOZACKA_SHOP)),
		).toEqual(['phone:608191897']);
	});
});
