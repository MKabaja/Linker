import 'server-only';
import { z } from 'zod';
import type { ShopMatchingConfig } from '@/features/returns/model/returns/returns.types';
import {
	SHOP_PROFILES,
	shopMatchingConfigByProfile,
} from '@/features/returns/model/scanning/shop-profiles.constants';

const DEFAULT_SHOP_PROFILE = 'kozacka';

const shopEnvSchema = z.object({
	SHOP_PROFILE: z.preprocess(
		(value) => (typeof value === 'string' ? value.trim() || undefined : value),
		z.enum(SHOP_PROFILES).default(DEFAULT_SHOP_PROFILE),
	),
});

let cachedShopConfig: ShopMatchingConfig | null = null;

/**
 * Zwraca dane sklepu do dopasowywania etykiet zwrotów, wybrane zmienną `SHOP_PROFILE`.
 *
 * @remarks
 * Brak albo pusta zmienna daje profil `kozacka`. Zmienna jest czytana raz, przy pierwszym wywołaniu;
 * kolejne zwracają ten sam obiekt. Wynik jest serializowalny, więc można go przekazać propsami do Client Components.
 *
 * @throws {Error} Gdy `SHOP_PROFILE` ma wartość spoza `kozacka` i `demo` (przy każdym wywołaniu, aż do poprawienia).
 */
function getShopMatchingConfig(): ShopMatchingConfig {
	if (cachedShopConfig) {
		return cachedShopConfig;
	}

	const parsedEnv = shopEnvSchema.safeParse(process.env);

	if (!parsedEnv.success) {
		throw new Error(
			`Invalid shop configuration:
${z.prettifyError(parsedEnv.error)}`,
		);
	}

	cachedShopConfig = shopMatchingConfigByProfile[parsedEnv.data.SHOP_PROFILE];

	return cachedShopConfig;
}

export { getShopMatchingConfig };
