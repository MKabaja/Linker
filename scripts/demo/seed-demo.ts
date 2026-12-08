import { loadEnvConfig } from '@next/env';
import { z } from 'zod';
import { newUserSchema } from '@/features/auth/model/auth.schemas';
import { checkDemoEnvironment } from './demo-environment';

type DemoAccount = { email: string; password: string };

type DemoAccountResult =
	| { status: 'ok'; account: DemoAccount }
	| { status: 'invalid'; reason: string };

type SyncOutcome = { status: 'ok' } | { status: 'failed'; reason: string };

const DEMO_ACCOUNT_NAME = 'Demo';
const FAKE_BASELINKER_TOKEN = 'demo-token';
const MIN_BASELINKER_PAUSE_MILLISECONDS = '650';

const demoAccountSchema = z.object({
	email: newUserSchema.shape.email,
	password: newUserSchema.shape.password,
});

main().catch(exitWithUnexpectedError);

async function main() {
	loadEnvConfig(process.cwd());

	const environmentCheck = checkDemoEnvironment(process.env);

	if (environmentCheck.status === 'refused') {
		exitWithError(
			`Odmowa: seed działa tylko na demo (atrapa BaseLinkera, baza *_demo). ${environmentCheck.reason}`,
		);
	}

	const accountResult = readDemoAccount(process.env);

	if (accountResult.status === 'invalid') {
		exitWithError(`Odmowa: ${accountResult.reason}`);
	}

	console.log(`Seed czyści całą bazę ${environmentCheck.databaseTarget}.`);
	prepareSyncEnvironment();

	if (!(await isFakeServiceAnswering())) {
		exitWithError(
			'Atrapa usług nie odpowiada. Uruchom najpierw npm run demo:services.',
		);
	}

	await resetDatabase();
	const demoUserId = await createDemoUser(accountResult.account);

	const syncOutcome = await syncDemoOrders();

	if (syncOutcome.status === 'failed') {
		exitWithError(
			`Synchronizacja zamówień nie powiodła się: ${syncOutcome.reason}`,
		);
	}

	await createDemoReturns(demoUserId);

	await printSummary(accountResult.account.email);
	process.exit(0);
}

function readDemoAccount(
	variables: Record<string, string | undefined>,
): DemoAccountResult {
	const parsed = demoAccountSchema.safeParse({
		email: variables.DEMO_USER_EMAIL,
		password: variables.DEMO_USER_PASSWORD,
	});

	if (!parsed.success) {
		return {
			status: 'invalid',
			reason: `ustaw poprawne DEMO_USER_EMAIL i DEMO_USER_PASSWORD.\n${z.prettifyError(parsed.error)}`,
		};
	}

	return { status: 'ok', account: parsed.data };
}

function prepareSyncEnvironment() {
	process.env.RETURNS_SYNC_ENABLED = 'true';
	process.env.BASELINKER_PAUSE_MS = MIN_BASELINKER_PAUSE_MILLISECONDS;

	if (!process.env.BASELINKER_TOKEN?.trim()) {
		process.env.BASELINKER_TOKEN = FAKE_BASELINKER_TOKEN;
	}
}

async function isFakeServiceAnswering(): Promise<boolean> {
	const { fetchBaseLinkerOrderStatuses } = await import(
		'@/features/returns/server/sources/baselinker/baselinker.client'
	);
	const result = await fetchBaseLinkerOrderStatuses();

	return result.status === 'ok';
}

async function resetDatabase() {
	const { db } = await import('@/database/client');
	const { indexedOrderItems } = await import(
		'@/database/schema/indexed-order-items.schema'
	);
	const { indexedOrderReturns } = await import(
		'@/database/schema/indexed-order-returns.schema'
	);
	const { indexedOrders } = await import(
		'@/database/schema/indexed-orders.schema'
	);
	const { indexedPackages } = await import(
		'@/database/schema/indexed-packages.schema'
	);
	const { productImages } = await import(
		'@/database/schema/product-images.schema'
	);
	const { returnEvents } = await import(
		'@/database/schema/return-events.schema'
	);
	const { returnItems } = await import('@/database/schema/return-items.schema');
	const { returns } = await import('@/database/schema/returns.schema');
	const { scanLogs } = await import('@/database/schema/scan-logs.schema');
	const { sessions } = await import('@/database/schema/sessions.schema');
	const { syncState } = await import('@/database/schema/sync-state.schema');
	const { users } = await import('@/database/schema/users.schema');

	await db.transaction(async (transaction) => {
		await transaction.delete(returnEvents);
		await transaction.delete(returnItems);
		await transaction.delete(returns);
		await transaction.delete(scanLogs);
		await transaction.delete(indexedOrderItems);
		await transaction.delete(indexedPackages);
		await transaction.delete(indexedOrders);
		await transaction.delete(indexedOrderReturns);
		await transaction.delete(syncState);
		await transaction.delete(productImages);
		await transaction.delete(sessions);
		await transaction.delete(users);
	});
}

async function createDemoUser({
	email,
	password,
}: DemoAccount): Promise<number> {
	const { createUser } = await import(
		'@/features/auth/server/services/users.service'
	);
	const result = await createUser({
		name: DEMO_ACCOUNT_NAME,
		email,
		password,
		role: 'employee',
	});

	if (result.status === 'emailTaken') {
		exitWithError(`Konto ${email} już istnieje po czyszczeniu bazy.`);
	}

	return result.id;
}

async function createDemoReturns(userId: number) {
	const { planDemoReturns } = await import(
		'@/features/demo/server/services/demo-returns.service'
	);
	const { createReturn } = await import(
		'@/features/returns/server/services/returns/returns.service'
	);
	const plans = planDemoReturns(new Date());

	for (const { orderId, matchedBy, scannedLabel, receivedAt } of plans) {
		const result = await createReturn({
			orderId,
			userId,
			matchedBy,
			scannedLabel,
			now: receivedAt,
		});

		if (result.status !== 'created') {
			exitWithError(
				`Nie udało się zapisać zwrotu demo dla zamówienia ${orderId}: ${result.status}.`,
			);
		}
	}

	console.log(`Zwroty demo: zapisano ${plans.length}.`);
}

async function syncDemoOrders(): Promise<SyncOutcome> {
	const { syncOrderIndex, syncPendingPackages } = await import(
		'@/features/returns/server/services/order-index/order-index-sync.service'
	);

	const ordersSummary = await syncOrderIndex(new Date());

	if (ordersSummary.status !== 'ok') {
		return { status: 'failed', reason: JSON.stringify(ordersSummary) };
	}

	console.log(`Zamówienia: pobrano ${ordersSummary.fetchedOrders}.`);

	let pendingPackages = ordersSummary.pendingPackages;

	while (pendingPackages > 0) {
		const packagesSummary = await syncPendingPackages(new Date());

		if (packagesSummary.status !== 'ok') {
			return { status: 'failed', reason: JSON.stringify(packagesSummary) };
		}

		if (packagesSummary.checkedOrders === 0) {
			break;
		}

		pendingPackages = packagesSummary.pendingPackages;
		console.log(`Paczki: do sprawdzenia zostało ${pendingPackages}.`);
	}

	return { status: 'ok' };
}

async function printSummary(email: string) {
	const { db } = await import('@/database/client');
	const { indexedOrders } = await import(
		'@/database/schema/indexed-orders.schema'
	);
	const indexedOrderCount = await db.$count(indexedOrders);

	console.log(`Gotowe. Zamówień w indeksie: ${indexedOrderCount}.`);
	console.log(`Konto demo: ${email}`);
}

function exitWithUnexpectedError(error: unknown): never {
	const secrets = [
		process.env.DEMO_USER_PASSWORD,
		process.env.DATABASE_URL,
	].filter((secret): secret is string => Boolean(secret));
	const message = error instanceof Error ? error.message : String(error);
	const safeMessage = secrets.reduce(
		(text, secret) => text.replaceAll(secret, '***'),
		message,
	);

	return exitWithError(`Nieoczekiwany błąd: ${safeMessage}`);
}

function exitWithError(message: string): never {
	console.error(message);
	process.exit(1);
}
