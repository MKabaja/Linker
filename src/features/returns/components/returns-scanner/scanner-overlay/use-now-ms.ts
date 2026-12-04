import { useEffect, useState } from 'react';

export function useNowMs(tickMs: number): number {
	const [nowMs, setNowMs] = useState(0);

	useEffect(() => {
		const clock = setInterval(() => setNowMs(Date.now()), tickMs);
		return () => clearInterval(clock);
	}, [tickMs]);

	return nowMs;
}
