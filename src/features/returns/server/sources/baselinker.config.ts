import 'server-only';
import { z } from 'zod';

const DEFAULT_ENDPOINT = 'https://api.baselinker.com/connector.php';
const BASELINKER_TIMEOUT_MILLISECONDS = 20_000;
const WMS_EXTRA_FIELD_ID = '77709';
const MIN_PAUSE_MILLISECONDS = 650;
const DEFAULT_PAUSE_MILLISECONDS = 1500;
const DEFAULT_INVENTORY_ID = 18840;

type BaseLinkerConfig = {
	token: string | null;
	endpoint: string;
	pauseMilliseconds: number;
	inventoryId: number;
};

const baseLinkerEnvSchema = z.object({
	BASELINKER_TOKEN: z
		.string()
		.trim()
		.optional()
		.transform((token) => token || null),
	BASELINKER_ENDPOINT: z.preprocess(
		(value) => value || undefined,
		z.url({ protocol: /^https?$/ }).default(DEFAULT_ENDPOINT),
	),
	BASELINKER_PAUSE_MS: z.coerce
		.number()
		.int()
		.min(MIN_PAUSE_MILLISECONDS)
		.catch(DEFAULT_PAUSE_MILLISECONDS),
	BASELINKER_INVENTORY_ID: z.coerce
		.number()
		.int()
		.positive()
		.catch(DEFAULT_INVENTORY_ID),
});

/**
 * Czyta konfigurację BaseLinkera ze zmiennych środowiskowych.
 *
 * @remarks
 * Pusty token oznacza wyłączoną integrację, a brak albo niepoprawna pauza
 * (poniżej 650 ms) daje domyślne 1500 ms. Pusty `BASELINKER_ENDPOINT` daje adres domyślny.
 *
 * @throws {Error} Gdy `BASELINKER_ENDPOINT` jest ustawiony, ale nie jest adresem http(s).
 */
function getBaseLinkerConfig(): BaseLinkerConfig {
	const parsedEnv = baseLinkerEnvSchema.safeParse(process.env);

	if (!parsedEnv.success) {
		throw new Error(
			`Invalid BaseLinker configuration:
${z.prettifyError(parsedEnv.error)}`,
		);
	}

	const env = parsedEnv.data;

	return {
		token: env.BASELINKER_TOKEN,
		endpoint: env.BASELINKER_ENDPOINT,
		pauseMilliseconds: env.BASELINKER_PAUSE_MS,
		inventoryId: env.BASELINKER_INVENTORY_ID,
	};
}

function isBaseLinkerEnabled(): boolean {
	return getBaseLinkerConfig().token !== null;
}

export {
	BASELINKER_TIMEOUT_MILLISECONDS,
	type BaseLinkerConfig,
	getBaseLinkerConfig,
	isBaseLinkerEnabled,
	WMS_EXTRA_FIELD_ID,
};
