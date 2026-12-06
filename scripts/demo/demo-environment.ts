type DemoEnvironmentVariables = Record<string, string | undefined>;

type DemoEnvironmentCheck =
	| { status: 'ok'; databaseTarget: string }
	| { status: 'refused'; reason: string };

type DatabaseTargetResult =
	| { status: 'ok'; target: string }
	| { status: 'refused'; reason: string };

const LOOPBACK_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '[::1]']);
const HTTP_PROTOCOLS = new Set(['http:', 'https:']);
const DATABASE_PROTOCOLS = new Set(['postgres:', 'postgresql:']);
const DEMO_DATABASE_SUFFIX = '_demo';
const DEMO_SHOP_PROFILE = 'demo';
const DEFAULT_DATABASE_PORT = '5432';

/**
 * Sprawdza, czy środowisko jest bezpieczne dla seeda, który czyści całą bazę.
 *
 * @remarks
 * `BASELINKER_ENDPOINT` musi wskazywać host `127.0.0.1`, `localhost` albo `::1` (pusta wartość to prawdziwe API),
 * a nazwa bazy z `DATABASE_URL` musi kończyć się na `_demo`. `SHOP_PROFILE` musi mieć wartość `demo`. Wynik `ok` zawiera `host:port/nazwa_bazy` bez danych logowania.
 */
function checkDemoEnvironment(
	variables: DemoEnvironmentVariables,
): DemoEnvironmentCheck {
	const profileReason = findShopProfileRefusalReason(variables.SHOP_PROFILE);

	if (profileReason) {
		return { status: 'refused', reason: profileReason };
	}

	const endpointReason = findEndpointRefusalReason(
		variables.BASELINKER_ENDPOINT,
	);

	if (endpointReason) {
		return { status: 'refused', reason: endpointReason };
	}

	const database = resolveDatabaseTarget(variables.DATABASE_URL);

	if (database.status === 'refused') {
		return database;
	}

	return { status: 'ok', databaseTarget: database.target };
}

function findShopProfileRefusalReason(
	value: string | undefined,
): string | null {
	return value?.trim() === DEMO_SHOP_PROFILE
		? null
		: `SHOP_PROFILE musi mieć wartość "${DEMO_SHOP_PROFILE}", a demo z innym profilem sklepu źle dopasowuje etykiety.`;
}

function findEndpointRefusalReason(value: string | undefined): string | null {
	const trimmedValue = value?.trim() ?? '';

	if (trimmedValue === '') {
		return 'BASELINKER_ENDPOINT jest puste, więc aplikacja używałaby prawdziwego API.';
	}

	const url = parseUrl(trimmedValue);

	if (!url || !HTTP_PROTOCOLS.has(url.protocol)) {
		return 'BASELINKER_ENDPOINT nie jest poprawnym adresem http(s).';
	}

	if (!LOOPBACK_HOSTNAMES.has(url.hostname)) {
		return `BASELINKER_ENDPOINT wskazuje na host "${url.hostname}", a dozwolony jest tylko 127.0.0.1, localhost albo ::1.`;
	}

	return null;
}

function resolveDatabaseTarget(
	value: string | undefined,
): DatabaseTargetResult {
	const url = parseUrl(value?.trim() ?? '');

	if (!url || !DATABASE_PROTOCOLS.has(url.protocol)) {
		return {
			status: 'refused',
			reason: 'DATABASE_URL jest puste albo nie jest adresem postgres://.',
		};
	}

	const databaseName = decodeDatabaseName(url.pathname);

	if (!databaseName.endsWith(DEMO_DATABASE_SUFFIX)) {
		return {
			status: 'refused',
			reason: `Seed czyści całą bazę, a nazwa bazy "${databaseName}" nie kończy się na "${DEMO_DATABASE_SUFFIX}" (np. linker_demo).`,
		};
	}

	const port = url.port || DEFAULT_DATABASE_PORT;

	return {
		status: 'ok',
		target: `${url.hostname}:${port}/${databaseName}`,
	};
}

function decodeDatabaseName(pathname: string): string {
	const rawName = pathname.replace(/^\//, '');

	try {
		return decodeURIComponent(rawName);
	} catch {
		return rawName;
	}
}

function parseUrl(value: string): URL | null {
	try {
		return new URL(value);
	} catch {
		return null;
	}
}

export {
	checkDemoEnvironment,
	type DemoEnvironmentCheck,
	type DemoEnvironmentVariables,
};
