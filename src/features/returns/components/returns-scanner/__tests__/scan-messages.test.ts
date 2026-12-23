import { describe, expect, it } from 'vitest';
import type { Phase } from '@/features/returns/components/returns-scanner/returns-scanner.types';
import {
	describeNotice,
	describeSaveFailure,
} from '@/features/returns/components/returns-scanner/scan-messages';

const ORDER_ID = 356294791;
const CAMERA_ERROR = 'Brak zgody na aparat.';
const SCANNING: Phase = { kind: 'scanning' };
const SAVING: Phase = { kind: 'saving', orderId: ORDER_ID };
const FAILED: Phase = { kind: 'failed', message: 'Nie udało się zapisać.' };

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
	] as const)('%o → %s', (result, expected) => {
		expect(describeSaveFailure(result, ORDER_ID)).toBe(expected);
	});
});
