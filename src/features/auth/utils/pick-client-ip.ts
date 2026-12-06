const UNKNOWN_IP = 'unknown';

type ClientIpHeaders = {
	forwardedFor: string | null;
	realIp: string | null;
};

/**
 * Wybiera adres klienta z nagłówków reverse proxy.
 *
 * @remarks
 * Z `x-forwarded-for` bierze ostatni niepusty wpis, bo tylko ten dopisuje zaufane proxy;
 * wcześniejsze kontroluje klient. Gdy brak wpisów, używa `x-real-ip`, a w ostateczności `unknown`.
 */
export function pickClientIp({
	forwardedFor,
	realIp,
}: ClientIpHeaders): string {
	const lastForwardedAddress = (forwardedFor ?? '')
		.split(',')
		.map((address) => address.trim())
		.filter((address) => address !== '')
		.at(-1);

	return lastForwardedAddress || realIp?.trim() || UNKNOWN_IP;
}
