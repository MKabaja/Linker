import { useState } from 'react';
import type { ShopMatchingConfig } from '@/features/returns/model/returns/returns.types';
import type { SearchResponse } from '@/features/returns/model/scanning/order-search.types';
import type {
	RawRead,
	TraceEntry,
} from '@/features/returns/model/scanning/traces.types';
import type { Carrier } from '@/features/returns/utils/reading/carrier';
import { readsFromManual } from '@/features/returns/utils/reading/read-classifier';
import { requestTypedNumber } from '../scanner-actions';
import {
	checkTypedSuffix,
	decideAfterTraceSearch,
	type TypedSearch,
	type TypedSearchOutcome,
	toTypedSearchOutcome,
} from './manual-entry-steps';

type UseManualEntryOptions = {
	shop: ShopMatchingConfig;
	entries: TraceEntry[];
	carrier: Carrier | null;
	searchReads: (reads: RawRead[]) => Promise<SearchResponse | null>;
	isFinishing: () => boolean;
	onSubmit: () => void;
	onCandidatesFound: () => void;
	onTypedCandidatesFound: () => void;
};

type ManualEntry = {
	typedSearch: TypedSearch;
	submit: (text: string) => Promise<string>;
};

/**
 * Obsługuje ręczny wpis: najpierw szuka po tropach z tekstu, potem po końcówce numeru paczki.
 *
 * @remarks `submit` zwraca komunikat dla pracownika albo pusty tekst, gdy panel ma się zamknąć (także gdy skan w tym czasie się zakończył).
 */
export function useManualEntry({
	shop,
	entries,
	carrier,
	searchReads,
	isFinishing,
	onSubmit,
	onCandidatesFound,
	onTypedCandidatesFound,
}: UseManualEntryOptions): ManualEntry {
	const [typedSearch, setTypedSearch] = useState<TypedSearch>({
		suffix: '',
		candidates: [],
	});

	async function submit(text: string): Promise<string> {
		onSubmit();
		const reads = readsFromManual(text, shop);
		if (reads.length > 0) {
			const result = await searchReads(reads);
			if (isFinishing()) {
				return '';
			}
			const step = decideAfterTraceSearch(reads, result);
			if (step.kind === 'show-message') {
				return step.message;
			}
			if (step.kind === 'open-candidates') {
				onCandidatesFound();
				return '';
			}
		}
		const outcome = await searchTypedNumber(text);
		if (isFinishing()) {
			return '';
		}
		if (outcome.status === 'failed') {
			return outcome.message;
		}
		setTypedSearch(outcome.search);
		onTypedCandidatesFound();
		return '';
	}

	async function searchTypedNumber(text: string): Promise<TypedSearchOutcome> {
		const suffixCheck = checkTypedSuffix(text);
		if (suffixCheck.status === 'failed') {
			return suffixCheck;
		}
		const result = await requestTypedNumber({
			text,
			carrier: carrier ?? undefined,
			traces: entries.map(({ query }) => query),
		});
		return toTypedSearchOutcome(result, suffixCheck.suffix);
	}

	return { typedSearch, submit };
}
