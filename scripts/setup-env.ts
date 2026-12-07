import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface, type Interface } from 'node:readline/promises';
import { z } from 'zod';

type Answers = {
	baselinkerToken: string;
	primaveraToken: string;
	databaseUser: string;
	databasePassword: string;
	databaseName: string;
	databaseHost: string;
	databasePort: string;
	baselinkerInventoryId: string;
	primaveraPricelistUrl: string;
};

type Prompt = {
	label: string;
	defaultValue?: string;
	isRequired?: boolean;
};

type EnvValues = Record<string, string>;

const SYNC_SECRET_BYTES = 32;
const OUTPUT_PATH = path.resolve(
	process.cwd(),
	process.argv[2] ?? '.env.local',
);

const requiredText = z.string().trim().min(1);

const envSchema = z.object({
	BASELINKER_TOKEN: requiredText,
	PRIMAVERA_TOKEN: requiredText,
	BASELINKER_INVENTORY_ID: z.union([
		z.literal(''),
		z.coerce.number().int().positive(),
	]),
	PRIMAVERA_PRICELIST_URL: z.union([
		z.literal(''),
		z.url({ protocol: /^https?$/ }),
	]),
	DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
	SYNC_SECRET: z.string().min(SYNC_SECRET_BYTES),
});

const SECRET_KEYS = [
	'BASELINKER_TOKEN',
	'PRIMAVERA_TOKEN',
	'DATABASE_URL',
	'SYNC_SECRET',
];

main().catch(handleFailure);

async function main() {
	const readline = createInterface({
		input: process.stdin,
		output: process.stdout,
	});
	let isFinished = false;
	readline.on('SIGINT', () => readline.close());
	readline.on('close', () => {
		if (!isFinished) {
			handleFailure(new Error('Wejście zamknięte.'));
		}
	});

	try {
		if (!(await confirmOverwrite(readline))) {
			console.log('Przerwano. Plik nie został zmieniony.');
			return;
		}

		const answers = await askForAnswers(readline);
		const values = buildEnvValues(answers);
		envSchema.parse(values);

		writeFileSync(OUTPUT_PATH, toEnvFileContent(values), 'utf8');
		printSummary();
	} finally {
		isFinished = true;
		readline.close();
	}
}

async function confirmOverwrite(readline: Interface): Promise<boolean> {
	if (!existsSync(OUTPUT_PATH)) {
		return true;
	}

	const answer = await readline.question(
		`${path.basename(OUTPUT_PATH)} już istnieje. Nadpisać? (t/N): `,
	);
	return ['t', 'tak', 'y', 'yes'].includes(answer.trim().toLowerCase());
}

async function askForAnswers(readline: Interface): Promise<Answers> {
	return {
		baselinkerToken: await ask(readline, {
			label: 'Token BaseLinkera',
			isRequired: true,
		}),
		primaveraToken: await ask(readline, {
			label: 'Token Primavery',
			isRequired: true,
		}),
		databaseUser: await ask(readline, {
			label: 'Użytkownik PostgreSQL',
			defaultValue: 'postgres',
		}),
		databasePassword: await ask(readline, {
			label: 'Hasło PostgreSQL',
			isRequired: true,
		}),
		databaseName: await ask(readline, {
			label: 'Nazwa bazy',
			defaultValue: 'linker',
		}),
		databaseHost: await ask(readline, {
			label: 'Host bazy',
			defaultValue: 'localhost',
		}),
		databasePort: await ask(readline, {
			label: 'Port bazy',
			defaultValue: '5432',
		}),
		baselinkerInventoryId: await ask(readline, {
			label: 'ID katalogu BaseLinkera (Enter = domyślny z kodu)',
		}),
		primaveraPricelistUrl: await ask(readline, {
			label: 'Adres cennika Primavery (Enter = domyślny z kodu)',
		}),
	};
}

async function ask(readline: Interface, prompt: Prompt): Promise<string> {
	const suffix = prompt.defaultValue ? ` [${prompt.defaultValue}]` : '';
	const answer = (await readline.question(`${prompt.label}${suffix}: `)).trim();

	if (answer) {
		return answer;
	}
	if (prompt.defaultValue) {
		return prompt.defaultValue;
	}
	if (!prompt.isRequired) {
		return '';
	}

	console.error('Ta wartość jest wymagana.');
	return ask(readline, prompt);
}

function buildEnvValues(answers: Answers): EnvValues {
	return {
		BASELINKER_TOKEN: answers.baselinkerToken,
		BASELINKER_ENDPOINT: '',
		BASELINKER_PAUSE_MS: '',
		BASELINKER_INVENTORY_ID: answers.baselinkerInventoryId,
		PRIMAVERA_TOKEN: answers.primaveraToken,
		PRIMAVERA_PRICELIST_URL: answers.primaveraPricelistUrl,
		DATABASE_URL: buildDatabaseUrl(answers),
		SYNC_SECRET: randomBytes(SYNC_SECRET_BYTES).toString('hex'),
		RETURNS_SYNC_ENABLED: 'true',
		OCR_SERVICE_URL: '',
		RETURNS_EVENT_LOG: 'true',
		RETURNS_LOG_OCR_TEXT: 'false',
		RETURNS_EVENT_LOG_DIR: '',
		SHOP_PROFILE: 'kozacka',
		DEMO_MODE: '',
	};
}

function buildDatabaseUrl(answers: Answers): string {
	const user = encodeURIComponent(answers.databaseUser);
	const password = encodeURIComponent(answers.databasePassword);
	const { databaseHost, databasePort, databaseName } = answers;

	return `postgresql://${user}:${password}@${databaseHost}:${databasePort}/${databaseName}`;
}

function toEnvFileContent(values: EnvValues): string {
	const lines = Object.entries(values).map(([key, value]) => `${key}=${value}`);
	return `${lines.join('\n')}\n`;
}

function printSummary() {
	console.log(`\nZapisano ${OUTPUT_PATH}`);

	for (const key of SECRET_KEYS) {
		console.log(`${key}: ustawiony`);
	}
	console.log('\nNastępne kroki:');
	console.log('  npm run db:migrate');
	console.log('  npm run user:create   (albo import danych)');
	console.log('  scripts\\start-linker.cmd build');
}

function handleFailure(error: unknown) {
	if (error instanceof z.ZodError) {
		console.error('Nieprawidłowe wartości, plik nie został zapisany:');
		for (const issue of error.issues) {
			console.error(`  ${issue.path.join('.')}: ${issue.message}`);
		}
	} else {
		console.error('\nPrzerwano. Plik nie został zmieniony.');
	}
	process.exit(1);
}
