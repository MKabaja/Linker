'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { ShopMatchingConfig } from '@/features/returns/model/returns/returns.types';
import { searchResponseSchema } from '@/features/returns/model/scanning/order-search.schemas';
import type {
	SearchCandidate,
	SearchResponse,
} from '@/features/returns/model/scanning/order-search.types';
import type {
	RawRead,
	TraceEntry,
} from '@/features/returns/model/scanning/traces.types';
import { createTraceCollector } from '@/features/returns/utils/traces/trace-collector';
import { recordScanEvent } from '../scan-log/scan-event-recorder';
import {
	buildReadEvents,
	buildTraceStateEvents,
	type TraceStateByTraceId,
} from '../scan-log/scan-events';

const SEARCH_URL = '/api/returns/search';
const REQUEST_TIMEOUT_MS = 10_000;
const UNAUTHORIZED_STATUS = 401;

type SearchProblem = 'unauthorized' | 'unavailable';

type AutoMatch = {
	candidate: SearchCandidate;
	entries: TraceEntry[];
	candidates: SearchCandidate[];
};

type UseTraceSearchOptions = {
	shop: ShopMatchingConfig;
	scanId: string;
	onAutoMatch: (match: AutoMatch) => void;
};

type UseTraceSearchResult = {
	entries: TraceEntry[];
	result: SearchResponse | null;
	problem: SearchProblem | null;
	addReads: (reads: RawRead[]) => void;
	searchReads: (reads: RawRead[]) => Promise<SearchResponse | null>;
	stop: () => void;
	resume: () => void;
};

/**
 * Zbiera tropy skanu (kolektor z głosowaniem) i wysyła je na `/api/returns/search`.
 * Najwyżej jedno żądanie naraz; zmiany w trakcie dają jedno kolejne. Decyzja `auto` wywołuje `onAutoMatch`.
 * Błędy sieci i serwera są stanem (`problem`), nie wyjątkiem; żądanie ma limit 10 s.
 */
function useTraceSearch({
	scanId,
	shop,
	onAutoMatch,
}: UseTraceSearchOptions): UseTraceSearchResult {
	const [collector] = useState(() => createTraceCollector({ shop }));
	const [entries, setEntries] = useState<TraceEntry[]>([]);
	const [result, setResult] = useState<SearchResponse | null>(null);
	const [problem, setProblem] = useState<SearchProblem | null>(null);
	const busyRef = useRef<Promise<void> | null>(null);
	const isPendingRef = useRef(false);
	const isStoppedRef = useRef(false);
	const latestResultRef = useRef<SearchResponse | null>(null);
	const abortRef = useRef(new AbortController());
	const seenReadsRef = useRef(new Set<string>());
	const loggedTraceStatesRef = useRef<TraceStateByTraceId>(new Map());
	const handleAutoMatch = useEffectEvent(onAutoMatch);

	useEffect(() => {
		const controller = new AbortController();
		abortRef.current = controller;
		return () => controller.abort();
	}, []);

	function addReads(reads: RawRead[]) {
		if (reads.length === 0 || isStoppedRef.current) {
			return;
		}
		for (const event of buildReadEvents(reads, seenReadsRef.current, shop)) {
			recordScanEvent(scanId, event);
		}
		const changed = collector.addReads(reads);
		recordTraceStates(changed);
		setEntries(collector.entries());
		if (changed.length > 0) {
			requestSearch();
		}
	}

	async function searchReads(reads: RawRead[]) {
		addReads(reads);
		while (busyRef.current) {
			await busyRef.current;
		}
		return latestResultRef.current;
	}

	function recordTraceStates(changedEntries: TraceEntry[]) {
		for (const event of buildTraceStateEvents(
			changedEntries,
			loggedTraceStatesRef.current,
		)) {
			recordScanEvent(scanId, event);
		}
	}

	function resume() {
		isStoppedRef.current = false;
	}

	function stop() {
		isStoppedRef.current = true;
	}

	function requestSearch() {
		if (isStoppedRef.current) {
			return;
		}
		if (busyRef.current) {
			isPendingRef.current = true;
			return;
		}
		if (collector.needsSearch()) {
			busyRef.current = performSearch();
		}
	}

	async function performSearch() {
		const sent = collector.queries();
		try {
			const response = await fetch(SEARCH_URL, {
				method: 'POST',
				headers: { 'X-Scan-Session': scanId },
				body: JSON.stringify({ traces: sent }),
				signal: AbortSignal.any([
					abortRef.current.signal,
					AbortSignal.timeout(REQUEST_TIMEOUT_MS),
				]),
			});
			if (response.status === UNAUTHORIZED_STATUS) {
				setProblem('unauthorized');
				return;
			}
			if (!response.ok) {
				setProblem('unavailable');
				return;
			}
			const searchResponse = searchResponseSchema.parse(await response.json());
			if (isStoppedRef.current) {
				return;
			}
			collector.markResult(searchResponse, sent);
			latestResultRef.current = searchResponse;
			setProblem(null);
			setResult(searchResponse);
			setEntries(collector.entries());
			recordTraceStates(collector.entries());
			const [best] = searchResponse.candidates;
			if (searchResponse.decision === 'auto' && best) {
				handleAutoMatch({
					candidate: best,
					entries: collector.entries(),
					candidates: searchResponse.candidates,
				});
			}
		} catch {
			if (!abortRef.current.signal.aborted) {
				setProblem('unavailable');
			}
		} finally {
			busyRef.current = null;
			if (isPendingRef.current) {
				isPendingRef.current = false;
				requestSearch();
			}
		}
	}

	return { entries, result, problem, addReads, searchReads, stop, resume };
}

export {
	type AutoMatch,
	type SearchProblem,
	type UseTraceSearchResult,
	useTraceSearch,
};
