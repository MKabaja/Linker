import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createLabelSpecs } from '@/features/demo/server/sources/demo-label-specs';
import { renderLabelsPage } from '@/features/demo/server/sources/demo-label-template';
import { createDemoStore } from '@/features/demo/server/sources/demo-store';
import { STORE_SEED } from '@/features/demo/server/sources/demo-store-seed';

const OUTPUT_FILE_NAME = 'demo-labels.html';
const DEFAULT_OUTPUT_DIRECTORY = '.demo';

main().catch((error) => {
	console.error(error instanceof Error ? error.message : 'Nieznany błąd');
	process.exit(1);
});

async function main(): Promise<void> {
	const store = createDemoStore({ seed: STORE_SEED, now: new Date() });
	const labels = createLabelSpecs(store);
	const outputDirectory = path.resolve(
		process.argv[2] ?? DEFAULT_OUTPUT_DIRECTORY,
	);
	const outputPath = path.join(outputDirectory, OUTPUT_FILE_NAME);

	await mkdir(outputDirectory, { recursive: true });
	await writeFile(outputPath, renderLabelsPage(labels), 'utf8');
	console.log(`Zapisano ${labels.length} etykiet: ${outputPath}`);
}
