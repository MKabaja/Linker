import { describe, expect, it } from 'vitest';
import {
	frameRectToVideo,
	isSquareLike,
	mapPointFromCover,
	mapRectToCover,
	pickNearestToPoint,
	regionAroundPoint,
	stripRegionBelowDataMatrix,
} from '@/features/returns/utils/scanner/scanner-geometry';

describe('mapRectToCover', () => {
	const frame = { width: 1600, height: 1200 };

	it('przy tej samej proporcji tylko skaluje', () => {
		const result = mapRectToCover({
			rect: { x: 400, y: 300, width: 200, height: 100 },
			frame,
			container: { width: 800, height: 600 },
		});

		expect(result).toEqual({ x: 200, y: 150, width: 100, height: 50 });
	});

	it('na wysokim ekranie przycina boki klatki', () => {
		const result = mapRectToCover({
			rect: { x: 800, y: 600, width: 160, height: 120 },
			frame,
			container: { width: 400, height: 900 },
		});

		expect(result).toEqual({ x: 200, y: 450, width: 120, height: 90 });
	});

	it('na szerokim ekranie przycina górę i dół', () => {
		const result = mapRectToCover({
			rect: { x: 0, y: 0, width: 1600, height: 1200 },
			frame,
			container: { width: 1600, height: 600 },
		});

		expect(result).toEqual({ x: 0, y: -300, width: 1600, height: 1200 });
	});

	it('zwraca null dla pustego wymiaru', () => {
		const result = mapRectToCover({
			rect: { x: 0, y: 0, width: 1, height: 1 },
			frame: { width: 0, height: 0 },
			container: { width: 100, height: 100 },
		});

		expect(result).toBeNull();
	});
});

describe('stripRegionBelowDataMatrix', () => {
	it('liczy pasek względem dłuższego boku ramki', () => {
		const strip = stripRegionBelowDataMatrix({
			x: 500,
			y: 100,
			width: 90,
			height: 100,
		});

		expect(strip.x).toBeCloseTo(400);
		expect(strip.y).toBeCloseTo(100 + 100 + 45);
		expect(strip.width).toBeCloseTo(290);
		expect(strip.height).toBeCloseTo(60);
	});
});

describe('isSquareLike', () => {
	it('odróżnia DataMatrix od paska kodu kreskowego', () => {
		expect(isSquareLike({ x: 0, y: 0, width: 100, height: 95 })).toBe(true);
		expect(isSquareLike({ x: 0, y: 0, width: 300, height: 60 })).toBe(false);
		expect(isSquareLike({ x: 0, y: 0, width: 100, height: 160 })).toBe(false);
		expect(isSquareLike({ x: 0, y: 0, width: 100, height: 75 })).toBe(true);
		expect(isSquareLike({ x: 0, y: 0, width: 100, height: 60 })).toBe(false);
	});
});

describe('frameRectToVideo', () => {
	it('cofa skalowanie i przesunięcie wycinka', () => {
		const result = frameRectToVideo(
			{ x: 200, y: 100, width: 400, height: 80 },
			{ scale: 2, offsetX: 50, offsetY: 300 },
		);

		expect(result).toEqual({ x: 150, y: 350, width: 200, height: 40 });
	});
});

describe('mapPointFromCover', () => {
	const frame = { width: 1600, height: 1200 };

	it('na wysokim ekranie dolicza przycięte boki klatki', () => {
		const point = mapPointFromCover({
			point: { x: 200, y: 450 },
			frame,
			container: { width: 400, height: 900 },
		});

		expect(point).toEqual({ x: 800, y: 600 });
	});

	it('jest odwrotnością mapRectToCover', () => {
		const container = { width: 1600, height: 600 };
		const rect = mapRectToCover({
			rect: { x: 320, y: 900, width: 0, height: 0 },
			frame,
			container,
		});

		const point = mapPointFromCover({
			point: { x: rect?.x ?? 0, y: rect?.y ?? 0 },
			frame,
			container,
		});

		expect(point?.x).toBeCloseTo(320);
		expect(point?.y).toBeCloseTo(900);
	});

	it('zwraca null dla punktu poza klatką i pustego wymiaru', () => {
		const container = { width: 800, height: 600 };

		expect(
			mapPointFromCover({ point: { x: 10, y: -10 }, frame, container }),
		).toBeNull();
		expect(
			mapPointFromCover({ point: { x: 10, y: 700 }, frame, container }),
		).toBeNull();
		expect(
			mapPointFromCover({ point: { x: 900, y: 10 }, frame, container }),
		).toBeNull();
		expect(
			mapPointFromCover({
				point: { x: -10, y: 10 },
				frame,
				container: { width: 800, height: 600 },
			}),
		).toBeNull();
		expect(
			mapPointFromCover({
				point: { x: 10, y: 10 },
				frame,
				container: { width: 0, height: 600 },
			}),
		).toBeNull();
	});
});

describe('regionAroundPoint', () => {
	const frame = { width: 1920, height: 1440 };

	it('wyśrodkowuje pas na pełną szerokość na punkcie', () => {
		const region = regionAroundPoint({ x: 300, y: 720 }, frame);

		expect(region.x).toBe(0);
		expect(region.width).toBe(1920);
		expect(region.height).toBeCloseTo(504);
		expect(region.y).toBeCloseTo(720 - 252);
	});

	it('przy krawędzi przesuwa pas do wnętrza klatki', () => {
		expect(regionAroundPoint({ x: 0, y: 40 }, frame).y).toBe(0);
		const bottom = regionAroundPoint({ x: 0, y: 1430 }, frame);
		expect(bottom.y + bottom.height).toBeCloseTo(1440);
	});
});

describe('pickNearestToPoint', () => {
	const left = { value: 'left', bbox: { x: 0, y: 0, width: 100, height: 40 } };
	const right = {
		value: 'right',
		bbox: { x: 600, y: 0, width: 100, height: 40 },
	};

	it('wybiera kod, którego ramka jest najbliżej punktu', () => {
		expect(pickNearestToPoint([left, right], { x: 500, y: 20 })).toBe(right);
		expect(pickNearestToPoint([left, right], { x: 50, y: 20 })).toBe(left);
		expect(pickNearestToPoint([left, right], { x: 350, y: 20 })).toBe(left);
		const wide = { bbox: { x: 0, y: 0, width: 1000, height: 40 } };
		const near = { bbox: { x: 560, y: 0, width: 10, height: 40 } };
		expect(pickNearestToPoint([near, wide], { x: 500, y: 20 })).toBe(wide);
		const above = { bbox: { x: 0, y: 0, width: 100, height: 40 } };
		const below = { bbox: { x: 0, y: 300, width: 100, height: 40 } };
		expect(pickNearestToPoint([above, below], { x: 50, y: 250 })).toBe(below);
	});

	it('pomija kody bez ramki', () => {
		const withoutBox = { value: 'none', bbox: undefined };

		expect(pickNearestToPoint([withoutBox], { x: 0, y: 0 })).toBeNull();
		expect(pickNearestToPoint([withoutBox, left], { x: 0, y: 0 })).toBe(left);
	});
});
