import 'server-only';
import { z } from 'zod';
import { newUserSchema } from '@/features/auth/model/auth.schemas';
import type { DemoAccount } from '@/features/auth/model/auth.types';

const demoAccountSchema = z.object({
	email: newUserSchema.shape.email,
	password: newUserSchema.shape.password,
});

/**
 * Zwraca dane konta demo do pokazania na ekranie logowania albo `null`.
 *
 * @remarks
 * Zwraca `null`, gdy `DEMO_MODE` po przycięciu białych znaków nie jest dokładnie `true` (brak, pusta, `false` i każda inna wartość),
 * albo `DEMO_USER_EMAIL` / `DEMO_USER_PASSWORD` nie przechodzą walidacji z `newUserSchema`. Nigdy nie rzuca,
 * bo flaga jest kosmetyczna i błędna wartość nie może psuć strony logowania. Przy wyłączonej fladze hasło nie jest czytane ze środowiska.
 * Wynik jest serializowalny, więc trafia propsami do Client Components.
 */
function getDemoAccount(): DemoAccount | null {
	if (!isDemoMode()) {
		return null;
	}

	const parsedAccount = demoAccountSchema.safeParse({
		email: process.env.DEMO_USER_EMAIL,
		password: process.env.DEMO_USER_PASSWORD,
	});

	return parsedAccount.success ? parsedAccount.data : null;
}

/**
 * Sprawdza, czy aplikacja działa jako publiczne demo: `DEMO_MODE` po przycięciu białych znaków równe `true`.
 * Każda inna wartość (także brak) oznacza produkcję.
 */
function isDemoMode(): boolean {
	return process.env.DEMO_MODE?.trim() === 'true';
}

export { getDemoAccount, isDemoMode };
