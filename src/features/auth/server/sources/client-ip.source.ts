import 'server-only';
import { headers } from 'next/headers';
import { pickClientIp } from '@/features/auth/utils/pick-client-ip';

/**
 * Zwraca adres klienta z nagłówków reverse proxy.
 *
 * @remarks
 * Ufa tylko ostatniemu wpisowi `x-forwarded-for`, dopisanemu przez jedno reverse proxy; wcześniejsze
 * wpisy może ustawić klient. Bez proxy nagłówki można sfałszować, co jest akceptowane w sieci LAN.
 * Bez nagłówków wszyscy klienci dzielą wspólny wpis `unknown`.
 */
async function readClientIp(): Promise<string> {
	const headerList = await headers();

	return pickClientIp({
		forwardedFor: headerList.get('x-forwarded-for'),
		realIp: headerList.get('x-real-ip'),
	});
}

export { readClientIp };
