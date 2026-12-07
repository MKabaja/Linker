import type { TraceEntry } from '@/features/returns/model/scanning/traces.types';
import type { Phase, SaveResult } from './returns-scanner.types';

type NoticeAction = 'retry' | 'login' | null;

type Notice = { message: string; action: NoticeAction };

type NoticeInput = {
	phase: Phase;
	cameraErrorMessage: string | null;
	problem: 'unauthorized' | 'unavailable' | null;
};

function describeNotice({
	phase,
	cameraErrorMessage,
	problem,
}: NoticeInput): Notice | null {
	if (phase.kind === 'saving') {
		return {
			message: `Znaleziono zamówienie ${phase.orderId}. Zapisuję zwrot…`,
			action: null,
		};
	}
	if (phase.kind === 'failed') {
		return { message: phase.message, action: 'retry' };
	}
	if (problem === 'unauthorized') {
		return { message: 'Sesja wygasła. Zaloguj się ponownie.', action: 'login' };
	}
	if (cameraErrorMessage) {
		return { message: cameraErrorMessage, action: 'retry' };
	}
	return null;
}

function describeStatus(
	phase: Phase,
	cameraStatus: 'starting' | 'ready' | 'error',
	entries: TraceEntry[],
): string {
	if (phase.kind === 'saving') {
		return 'Znaleziono';
	}
	if (phase.kind === 'failed' || cameraStatus === 'error') {
		return 'Błąd';
	}
	if (cameraStatus === 'starting') {
		return 'Uruchamiam aparat…';
	}
	return entries.length > 0 ? `Tropy: ${entries.length}` : 'Skanuję';
}

function describeSaveFailure(result: SaveResult, orderId: number): string {
	if (result.status === 'notFound') {
		return `Nie znaleziono zamówienia ${orderId}.`;
	}
	if (result.status === 'error') {
		return `Znaleziono zamówienie ${orderId}, ale nie udało się dodać zwrotu: ${result.message}`;
	}
	if (result.status === 'timeout') {
		return 'Brak odpowiedzi serwera. Sprawdź połączenie i spróbuj ponownie.';
	}
	return 'Nie udało się zapisać zwrotu (nieprawidłowe dane).';
}

export {
	describeNotice,
	describeSaveFailure,
	describeStatus,
	type Notice,
	type NoticeInput,
};
