import 'server-only';
import { z } from 'zod';

const DEFAULT_PRICELIST_URL = 'https://orders.pvex.pl/pricelist.php';
const PRIMAVERA_FETCH_TIMEOUT_MS = 15_000;
const PRIMAVERA_CACHE_FRESH_MS = 60_000;
const PRIMAVERA_CACHE_EXPIRE_MS = 5 * 60_000;

const primaveraEnvSchema = z.object({
	PRIMAVERA_PRICELIST_URL: z.preprocess(
		(value) => value || undefined,
		z.url({ protocol: /^https?$/ }).default(DEFAULT_PRICELIST_URL),
	),
});

/**
 * Czyta adres cennika Primavery z `PRIMAVERA_PRICELIST_URL`.
 *
 * @remarks Brak zmiennej albo pusty string daje adres domyślny.
 * @throws {Error} Gdy zmienna jest ustawiona, ale nie jest adresem http(s).
 */
function getPrimaveraPricelistUrl(): string {
	const parsedEnv = primaveraEnvSchema.safeParse(process.env);

	if (!parsedEnv.success) {
		throw new Error(
			`Invalid Primavera configuration:
${z.prettifyError(parsedEnv.error)}`,
		);
	}

	return parsedEnv.data.PRIMAVERA_PRICELIST_URL;
}

export {
	getPrimaveraPricelistUrl,
	PRIMAVERA_CACHE_EXPIRE_MS,
	PRIMAVERA_CACHE_FRESH_MS,
	PRIMAVERA_FETCH_TIMEOUT_MS,
};
