import { describe, expect, it } from 'vitest';
import type { TraceEntry } from '@/features/returns/model/traces.types';
import { parseNumberRead } from '@/features/returns/utils/pattern-parser';
import type { Phase } from './returns-scanner.types';
import {
	describeNotice,
	describeSaveFailure,
	describeStatus,
} from './scan-messages';

const ORDER_ID = 356294791;
const CAMERA_ERROR = 'Brak zgody na aparat.';
const SCANNING: Phase = { kind: 'scanning' };
const SAVING: Phase = { kind: 'saving', orderId: ORDER_ID };
const FAILED: Phase = { kind: 'failed', message: 'Nie udało się zapisać.' };

function makeEntry(id: string): TraceEntry {
	return {
		id,
		kind: 'package',
		display: 'Numer 6209…4222',
		sources: ['rapid'],
		votes: 1,
		state: 'reading',
		version: 1,
		seenAt: 0,
		query: {
			id,
			kind: 'package',
			pattern: parseNumberRead('620999648845787530634222'),
		},
	};
}

describe('describeNotice', () => {
	it('w trakcie zapisu pokazuje znalezione zamówienie bez przycisku, mimo wygasłej sesji i błędu aparatu', () => {
		const notice = describeNotice({
			phase: SAVING,
			cameraErrorMessage: CAMERA_ERROR,
			problem: 'unauthorized',
		});

		expect(notice).toEqual({
			message: `Znaleziono zamówienie ${ORDER_ID}. Zapisuję zwrot…`,
			action: null,
		});
	});

	it('nieudany zapis pokazuje błąd z ponowieniem, mimo wygasłej sesji', () => {
		const notice = describeNotice({
			phase: FAILED,
			cameraErrorMessage: null,
			problem: 'unauthorized',
		});

		expect(notice).toEqual({ message: FAILED.message, action: 'retry' });
	});

	it('wygasła sesja prowadzi do logowania, mimo błędu aparatu', () => {
		const notice = describeNotice({
			phase: SCANNING,
			cameraErrorMessage: CAMERA_ERROR,
			problem: 'unauthorized',
		});

		expect(notice?.action).toBe('login');
	});

	it('błąd aparatu pokazuje jego komunikat z ponowieniem', () => {
		const notice = describeNotice({
			phase: SCANNING,
			cameraErrorMessage: CAMERA_ERROR,
			problem: null,
		});

		expect(notice).toEqual({ message: CAMERA_ERROR, action: 'retry' });
	});

	it('chwilowa niedostępność serwera nie zasłania skanu komunikatem', () => {
		const notice = describeNotice({
			phase: SCANNING,
			cameraErrorMessage: null,
			problem: 'unavailable',
		});

		expect(notice).toBeNull();
	});
});

describe('describeStatus', () => {
	const threeEntries = [makeEntry('t1'), makeEntry('t2'), makeEntry('t3')];

	it.each([
		['zapis trwa', SAVING, 'ready', [], 'Znaleziono'],
		['zapis się nie udał', FAILED, 'ready', [], 'Błąd'],
		['aparat zgłosił błąd', SCANNING, 'error', [], 'Błąd'],
		['aparat startuje', SCANNING, 'starting', [], 'Uruchamiam aparat…'],
		['są tropy', SCANNING, 'ready', threeEntries, 'Tropy: 3'],
		['brak tropów', SCANNING, 'ready', [], 'Skanuję'],
	] as const)('%s → %s', (_case, phase, cameraStatus, entries, expected) => {
		expect(describeStatus(phase, cameraStatus, [...entries])).toBe(expected);
	});
});

describe('describeSaveFailure', () => {
	it('błąd serwera podaje numer zamówienia i przyczynę', () => {
		const message = describeSaveFailure(
			{ status: 'error', message: 'baza niedostępna' },
			ORDER_ID,
		);

		expect(message).toContain(String(ORDER_ID));
		expect(message).toContain('baza niedostępna');
	});

	it.each([
		[{ status: 'notFound' }, `Nie znaleziono zamówienia ${ORDER_ID}.`],
		[
			{ status: 'timeout' },
			'Brak odpowiedzi serwera. Sprawdź połączenie i spróbuj ponownie.',
		],
		[
			{ status: 'invalid' },
			'Nie udało się zapisać zwrotu (nieprawidłowe dane).',
		],
	] as const)('%o → %s', (result, expected) => {
		expect(describeSaveFailure(result, ORDER_ID)).toBe(expected);
	});
});
