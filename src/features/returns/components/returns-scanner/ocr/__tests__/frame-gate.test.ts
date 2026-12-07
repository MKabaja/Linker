import { describe, expect, it } from 'vitest';
import { createFrameGate } from '@/features/returns/components/returns-scanner/ocr/frame-gate';

const SIZE = 16;
const MID_GRAY = 128;
const HIGH_CONTRAST = 127;
const LOW_CONTRAST = 40;

type FrameOptions = { contrast: number; isInverted?: boolean };

function makeCheckerboard({
	contrast,
	isInverted = false,
}: FrameOptions): Uint8ClampedArray {
	const pixels = new Uint8ClampedArray(SIZE * SIZE * 4);
	for (let y = 0; y < SIZE; y++) {
		for (let x = 0; x < SIZE; x++) {
			const isLight = ((x + y) % 2 === 0) !== isInverted;
			const value = MID_GRAY + (isLight ? contrast : -contrast);
			pixels.set([value, value, value, 255], (y * SIZE + x) * 4);
		}
	}
	return pixels;
}

function measureFrames(frames: Uint8ClampedArray[]) {
	const gate = createFrameGate();
	return frames.map((pixels) => gate.measure(pixels, SIZE, SIZE));
}

describe('createFrameGate', () => {
	const sharp = makeCheckerboard({ contrast: HIGH_CONTRAST });

	it('pierwsza klatka nie przechodzi, nawet ostra, bo nie ma z czym porównać ruchu', () => {
		const [first] = measureFrames([sharp]);

		expect(first.isReady).toBe(false);
	});

	it('ostra klatka przy nieruchomym aparacie przechodzi', () => {
		const [, second] = measureFrames([sharp, sharp]);

		expect(second.isReady).toBe(true);
	});

	it('jednolity obraz bez szczegółów nie przechodzi', () => {
		const flat = makeCheckerboard({ contrast: 0 });

		const [, second] = measureFrames([flat, flat]);

		expect(second.isReady).toBe(false);
	});

	it('ostra klatka w ruchu nie przechodzi', () => {
		const moved = makeCheckerboard({
			contrast: HIGH_CONTRAST,
			isInverted: true,
		});

		const [, second] = measureFrames([sharp, moved]);

		expect(second.sharpness).toBeGreaterThan(0);
		expect(second.isReady).toBe(false);
	});

	it('klatka mniej niż o połowę tak ostra jak niedawna najlepsza nie przechodzi, choć ma szczegóły i stoi', () => {
		const blurred = makeCheckerboard({ contrast: LOW_CONTRAST });

		const [, , steadyBlurred] = measureFrames([sharp, blurred, blurred]);

		expect(steadyBlurred.motion).toBe(0);
		expect(steadyBlurred.isReady).toBe(false);
	});

	it('ta sama klatka o niższej ostrości przechodzi, gdy nie było wcześniej ostrzejszej', () => {
		const blurred = makeCheckerboard({ contrast: LOW_CONTRAST });

		const [, second] = measureFrames([blurred, blurred]);

		expect(second.isReady).toBe(true);
	});

	it('po resecie zapomina poprzednią klatkę i najwyższą ostrość', () => {
		const gate = createFrameGate();
		const blurred = makeCheckerboard({ contrast: LOW_CONTRAST });
		gate.measure(sharp, SIZE, SIZE);
		gate.measure(sharp, SIZE, SIZE);

		gate.reset();
		const sameFrameAfterReset = gate.measure(sharp, SIZE, SIZE);
		gate.reset();
		const firstAfterReset = gate.measure(blurred, SIZE, SIZE);
		const secondAfterReset = gate.measure(blurred, SIZE, SIZE);

		expect(sameFrameAfterReset.isReady).toBe(false);
		expect(firstAfterReset.isReady).toBe(false);
		expect(secondAfterReset.isReady).toBe(true);
	});
});
