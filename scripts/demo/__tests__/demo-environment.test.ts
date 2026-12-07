import { describe, expect, it } from 'vitest';
import { checkDemoEnvironment } from '../demo-environment';

const LOCAL_BASELINKER = 'http://127.0.0.1:4010/connector.php';
const DEMO_DATABASE = 'postgres://user:secret@127.0.0.1:5432/linker_demo';

function check(
	baseLinkerEndpoint?: string,
	databaseUrl?: string,
	shopProfile = 'demo',
) {
	return checkDemoEnvironment({
		BASELINKER_ENDPOINT: baseLinkerEndpoint,
		DATABASE_URL: databaseUrl,
		SHOP_PROFILE: shopProfile,
	});
}

describe('checkDemoEnvironment', () => {
	it.each([
		LOCAL_BASELINKER,
		'http://localhost:4010/connector.php',
		'http://[::1]:4010/connector.php',
	])('akceptuje endpoint loopback (%s)', (endpoint) => {
		expect(check(endpoint, DEMO_DATABASE).status).toBe('ok');
	});

	it('zwraca cel bazy bez użytkownika i hasła', () => {
		expect(check(LOCAL_BASELINKER, DEMO_DATABASE)).toEqual({
			status: 'ok',
			databaseTarget: '127.0.0.1:5432/linker_demo',
		});
	});

	it.each([
		['puste', undefined],
		['białe znaki', '   '],
		['prawdziwe API', 'https://api.baselinker.com/connector.php'],
		['host w LAN', 'http://192.168.1.10/connector.php'],
		['0.0.0.0', 'http://0.0.0.0:4010/connector.php'],
		['sufiks domeny', 'http://127.0.0.1.evil.com/connector.php'],
		['dane logowania w adresie', 'http://localhost@evil.com/connector.php'],
		['niepoprawny adres', 'to nie jest url'],
		['inny protokół', 'ftp://127.0.0.1/connector.php'],
	])('odmawia endpointu: %s', (_label, endpoint) => {
		expect(check(endpoint, DEMO_DATABASE).status).toBe('refused');
	});

	it.each([
		['baza produkcyjna', 'postgres://u:p@127.0.0.1:5432/linker'],
		['demo na początku nazwy', 'postgres://u:p@127.0.0.1:5432/demo_linker'],
		[
			'_demo w środku nazwy',
			'postgres://u:p@127.0.0.1:5432/linker_demo_backup',
		],
		['brak nazwy bazy', 'postgres://u:p@127.0.0.1:5432'],
		['brak DATABASE_URL', undefined],
		['zły URL', 'nie-url'],
		['inny protokół', 'mysql://u:p@127.0.0.1:3306/linker_demo'],
	])('odmawia bazy: %s', (_label, databaseUrl) => {
		expect(check(LOCAL_BASELINKER, databaseUrl).status).toBe('refused');
	});
});

describe('checkDemoEnvironment: profil sklepu', () => {
	it.each([
		['kozacka', 'kozacka'],
		['puste', ''],
	])('odmawia profilu: %s', (_label, shopProfile) => {
		expect(check(LOCAL_BASELINKER, DEMO_DATABASE, shopProfile).status).toBe(
			'refused',
		);
	});

	it('odmawia, gdy SHOP_PROFILE nie jest ustawiony', () => {
		expect(
			checkDemoEnvironment({
				BASELINKER_ENDPOINT: LOCAL_BASELINKER,
				DATABASE_URL: DEMO_DATABASE,
			}).status,
		).toBe('refused');
	});
});
