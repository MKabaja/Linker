import {
	createServer,
	type IncomingMessage,
	type ServerResponse,
} from 'node:http';
import { z } from 'zod';
import {
	createDemoStore,
	type DemoStore,
} from '@/features/demo/server/sources/demo-store';
import { STORE_SEED } from '@/features/demo/server/sources/demo-store-seed';
import { answerBaseLinkerCall } from './fake-baselinker';

type DemoRequest = {
	method: string;
	pathname: string;
	searchParams: URLSearchParams;
	blToken: string;
	body: string;
};

type DemoResponse = { status: number; contentType: string; body: string };

type StoreHolder = { dayKey: string; store: DemoStore };

type RouteHandler = (request: DemoRequest, store: DemoStore) => DemoResponse;

type HandlerByRoute = Record<string, RouteHandler>;

const HOST = '127.0.0.1';
const MAX_BODY_BYTES = 1_000_000;
const JSON_CONTENT_TYPE = 'application/json; charset=utf-8';

const environmentSchema = z.object({
	DEMO_SERVICES_PORT: z.preprocess(
		(value) => value || undefined,
		z.coerce.number().int().min(1).max(65_535).default(4010),
	),
});

const handlerByRoute: HandlerByRoute = {
	'POST /connector.php': respondToBaseLinker,
};

function respond(request: DemoRequest, store: DemoStore): DemoResponse {
	const handler = Object.hasOwn(handlerByRoute, routeKey(request))
		? handlerByRoute[routeKey(request)]
		: respondNotFound;

	return handler(request, store);
}

function routeKey({ method, pathname }: DemoRequest): string {
	return `${method} ${pathname}`;
}

function respondToBaseLinker(
	{ blToken, body }: DemoRequest,
	store: DemoStore,
): DemoResponse {
	if (blToken === '') {
		return toJson({
			status: 'ERROR',
			error_code: 'ERROR_BAD_TOKEN',
			error_message: 'Brak tokenu API.',
		});
	}

	const form = new URLSearchParams(body);

	return toJson(
		answerBaseLinkerCall(store, {
			method: form.get('method') ?? '',
			parameters: parseJson(form.get('parameters') ?? '[]'),
		}),
	);
}

function respondNotFound(): DemoResponse {
	return toJson({ msg: 'Not found' }, 404);
}

function toJson(payload: unknown, status = 200): DemoResponse {
	return {
		status,
		contentType: JSON_CONTENT_TYPE,
		body: JSON.stringify(payload),
	};
}

function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

function refreshStoreOnNewDay(holder: StoreHolder, now: Date): StoreHolder {
	return holder.dayKey === toDayKey(now) ? holder : createStoreHolder(now);
}

function createStoreHolder(now: Date): StoreHolder {
	return {
		dayKey: toDayKey(now),
		store: createDemoStore({ seed: STORE_SEED, now }),
	};
}

function toDayKey(now: Date): string {
	return now.toISOString().slice(0, 10);
}

async function readBody(request: IncomingMessage): Promise<string | null> {
	const chunks: Buffer[] = [];
	let size = 0;

	for await (const chunk of request) {
		size += chunk.length;

		if (size > MAX_BODY_BYTES) {
			return null;
		}

		chunks.push(chunk);
	}

	return Buffer.concat(chunks).toString('utf8');
}

function sendResponse(
	response: ServerResponse,
	{ status, contentType, body }: DemoResponse,
): void {
	response.writeHead(status, { 'Content-Type': contentType });
	response.end(body);
}

async function toDemoRequest(
	request: IncomingMessage,
): Promise<DemoRequest | null> {
	const url = new URL(request.url ?? '/', `http://${HOST}`);
	const body = request.method === 'POST' ? await readBody(request) : '';

	if (body === null) {
		return null;
	}

	return {
		method: request.method ?? '',
		pathname: url.pathname,
		searchParams: url.searchParams,
		blToken: request.headers['x-bltoken']?.toString().trim() ?? '',
		body,
	};
}

function startServer(): void {
	const { DEMO_SERVICES_PORT: port } = environmentSchema.parse(process.env);
	let holder = createStoreHolder(new Date());

	const server = createServer(async (request, response) => {
		try {
			const demoRequest = await toDemoRequest(request);

			if (demoRequest === null) {
				response.once('finish', () => request.destroy());
				sendResponse(response, toJson({ msg: 'Payload too large' }, 413));
				return;
			}

			holder = refreshStoreOnNewDay(holder, new Date());
			sendResponse(response, respond(demoRequest, holder.store));
		} catch (error) {
			console.error(
				'Błąd obsługi żądania:',
				error instanceof Error ? error.message : 'nieznany',
			);
			sendResponse(response, toJson({ msg: 'Internal error' }, 500));
		}
	});

	server.listen(port, HOST, () => {
		console.log(
			`Atrapa BaseLinkera: http://${HOST}:${port} (POST /connector.php), zamówień: ${holder.store.orders.length}`,
		);
	});
}

startServer();
