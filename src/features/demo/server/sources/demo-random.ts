import 'server-only';

type Random = () => number;

function createRandom(seed: number): Random {
	let state = seed;

	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
	};
}

function pick<T>(random: Random, values: readonly T[]): T {
	return values[Math.floor(random() * values.length)];
}

function digits(random: Random, length: number): string {
	return Array.from({ length }, () => Math.floor(random() * 10)).join('');
}

export { createRandom, digits, pick, type Random };
