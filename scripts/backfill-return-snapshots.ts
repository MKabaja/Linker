import { loadEnvConfig } from '@next/env';

main().catch((error: unknown) => {
	console.error(
		`Nieoczekiwany błąd: ${error instanceof Error ? error.message : String(error)}`,
	);
	process.exit(1);
});

async function main() {
	loadEnvConfig(process.cwd());
	const { fillMissingReturnSnapshots } = await import(
		'@/features/returns/server/services/returns/returns.service'
	);

	const summary = await fillMissingReturnSnapshots(new Date());

	console.log(
		`Sprawdzono zwrotów: ${summary.checkedReturns}, uzupełniono: ${summary.filledReturns}.`,
	);

	if (summary.missingOrderIds.length > 0) {
		console.log(
			`Bez danych zamówienia (brak w indeksie i w BaseLinkerze albo błąd API): ${summary.missingOrderIds.join(', ')}`,
		);
	}

	process.exit(0);
}
