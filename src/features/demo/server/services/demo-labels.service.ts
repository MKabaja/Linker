import 'server-only';
import { createLabelSpecs } from '@/features/demo/server/sources/demo-label-specs';
import { renderLabelsPage } from '@/features/demo/server/sources/demo-label-template';
import { createDemoStore } from '@/features/demo/server/sources/demo-store';
import { STORE_SEED } from '@/features/demo/server/sources/demo-store-seed';

/**
 * Składa stronę HTML z etykietami do testu skanera, zgodnymi z danymi atrapy BaseLinkera i seeda.
 *
 * @remarks Numery na etykietach nie zależą od `now`, bo magazyn atrapy przesuwa z nim tylko daty.
 */
export function renderDemoLabelsPage(now: Date): string {
	const store = createDemoStore({ seed: STORE_SEED, now });

	return renderLabelsPage(createLabelSpecs(store));
}
