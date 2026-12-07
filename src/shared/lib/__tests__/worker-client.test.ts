import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	createWorkerClient,
	type WorkerReply,
} from '@/shared/lib/worker-client';

const TIMEOUT_MS = 1000;

type PostedMessage = { id: number } & Record<string, unknown>;

class FakeWorker {
	onmessage: ((event: { data: WorkerReply }) => void) | null = null;
	onerror: ((event: { message: string }) => void) | null = null;
	posted: PostedMessage[] = [];
	isTerminated = false;

	postMessage(message: PostedMessage): void {
		this.posted.push(message);
	}

	terminate(): void {
		this.isTerminated = true;
	}

	reply(reply: WorkerReply): void {
		this.onmessage?.({ data: reply });
	}

	crash(message: string): void {
		this.onerror?.({ message });
	}

	lastId(): number {
		const last = this.posted.at(-1);
		if (!last) {
			throw new Error('Wątek nie dostał wiadomości.');
		}
		return last.id;
	}
}

function isNumber(value: unknown): value is number {
	return typeof value === 'number';
}

function setUpClient() {
	const workers: FakeWorker[] = [];
	const client = createWorkerClient(() => {
		const worker = new FakeWorker();
		workers.push(worker);
		return worker as unknown as Worker;
	});

	function callForNumber() {
		return client.call(
			{ type: 'measure' },
			{ timeoutMs: TIMEOUT_MS, isValue: isNumber },
		);
	}

	return { client, workers, callForNumber };
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe('createWorkerClient', () => {
	it('startuje wątek dopiero przy pierwszym wywołaniu i używa go dla kolejnych', () => {
		const { workers, callForNumber } = setUpClient();
		expect(workers).toHaveLength(0);

		void callForNumber();
		void callForNumber();

		expect(workers).toHaveLength(1);
		expect(workers[0].posted).toHaveLength(2);
	});

	it('każda odpowiedź trafia do swojego wywołania, także w odwrotnej kolejności', async () => {
		const { workers, callForNumber } = setUpClient();
		const first = callForNumber();
		const second = callForNumber();
		const [firstMessage, secondMessage] = workers[0].posted;

		workers[0].reply({ id: secondMessage.id, ok: true, value: 2 });
		workers[0].reply({ id: firstMessage.id, ok: true, value: 1 });

		await expect(first).resolves.toBe(1);
		await expect(second).resolves.toBe(2);
	});

	it('błąd zadania zgłoszony przez wątek kończy wywołanie tym błędem', async () => {
		const { workers, callForNumber } = setUpClient();
		const call = callForNumber();

		workers[0].reply({
			id: workers[0].lastId(),
			ok: false,
			error: 'Brak klatki.',
		});

		await expect(call).rejects.toThrow('Brak klatki.');
	});

	it('odpowiedź o nieoczekiwanym kształcie jest odrzucona', async () => {
		const { workers, callForNumber } = setUpClient();
		const call = callForNumber();

		workers[0].reply({ id: workers[0].lastId(), ok: true, value: 'tekst' });

		await expect(call).rejects.toThrow('Nieoczekiwana odpowiedź');
	});

	it('zawieszony wątek jest zamykany po limicie czasu, a następne wywołanie startuje nowy', async () => {
		const { workers, callForNumber } = setUpClient();
		const call = callForNumber();
		const rejection = expect(call).rejects.toThrow('nie odpowiedział');

		vi.advanceTimersByTime(TIMEOUT_MS);
		await rejection;
		void callForNumber();

		expect(workers[0].isTerminated).toBe(true);
		expect(workers).toHaveLength(2);
	});

	it('awaria wątku odrzuca wszystkie czekające wywołania, a następne startuje nowy wątek', async () => {
		const { workers, callForNumber } = setUpClient();
		const first = callForNumber();
		const second = callForNumber();

		workers[0].crash('Wątek się wysypał.');
		void callForNumber();

		await expect(first).rejects.toThrow('Wątek się wysypał.');
		await expect(second).rejects.toThrow('Wątek się wysypał.');
		expect(workers).toHaveLength(2);
	});

	it('po zamknięciu odrzuca czekające i nowe wywołania bez startowania wątku', async () => {
		const { client, workers, callForNumber } = setUpClient();
		const pending = callForNumber();

		client.dispose();
		const afterDispose = callForNumber();

		await expect(pending).rejects.toThrow('zamknięty');
		await expect(afterDispose).rejects.toThrow('zamknięty');
		expect(workers).toHaveLength(1);
		expect(workers[0].isTerminated).toBe(true);
	});
});
