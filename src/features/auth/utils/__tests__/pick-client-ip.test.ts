import { describe, expect, it } from 'vitest';
import { pickClientIp } from '@/features/auth/utils/pick-client-ip';

describe('pickClientIp', () => {
	it('bierze ostatni adres, bo wcześniejsze kontroluje klient', () => {
		expect(
			pickClientIp({
				forwardedFor: '1.1.1.1, 2.2.2.2, 9.9.9.9',
				realIp: '8.8.8.8',
			}),
		).toBe('9.9.9.9');
	});

	it('zwraca jedyny adres', () => {
		expect(pickClientIp({ forwardedFor: '9.9.9.9', realIp: null })).toBe(
			'9.9.9.9',
		);
	});

	it('pomija puste wpisy i spacje', () => {
		expect(
			pickClientIp({ forwardedFor: ' 1.1.1.1 ,  9.9.9.9 , ,', realIp: null }),
		).toBe('9.9.9.9');
	});

	it('wraca do x-real-ip, a bez nagłówków do unknown', () => {
		expect(pickClientIp({ forwardedFor: ' , ', realIp: ' 8.8.8.8 ' })).toBe(
			'8.8.8.8',
		);
		expect(pickClientIp({ forwardedFor: null, realIp: null })).toBe('unknown');
	});
});
