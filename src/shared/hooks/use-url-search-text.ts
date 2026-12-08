import type { Route } from 'next';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useDebouncedCallback } from 'use-debounce';

type SearchHrefBuilder = (query: string) => Route;

type UrlSearchTextState = {
	searchText: string;
	changeSearchText: (text: string) => void;
	isPending: boolean;
};

const SEARCH_DEBOUNCE_MILLISECONDS = 300;

/**
 * Synchronizuje tekst pola wyszukiwania z parametrem `q` w adresie.
 *
 * Tekst zmienia się od razu, a adres po 300 ms bez pisania, przez `router.replace` z adresem z `buildHref`
 * (to on decyduje, które parametry zostają, np. bez `page`). Zmiana `q` z zewnątrz (np. przycisk „wstecz”)
 * nadpisuje tekst. `isPending` jest `true` do końca nawigacji z nowym hasłem.
 */
function useUrlSearchText(buildHref: SearchHrefBuilder): UrlSearchTextState {
	const router = useRouter();
	const urlQuery = useSearchParams().get('q') ?? '';
	const [searchText, setSearchText] = useState(urlQuery);
	const [sentQuery, setSentQuery] = useState(urlQuery);
	const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);
	const [isPending, startTransition] = useTransition();

	if (urlQuery !== seenUrlQuery) {
		setSeenUrlQuery(urlQuery);

		if (urlQuery !== sentQuery) {
			setSentQuery(urlQuery);
			setSearchText(urlQuery);
		}
	}

	const updateUrlQuery = useDebouncedCallback((text: string) => {
		const query = text.trim();

		if (query === sentQuery) {
			return;
		}

		setSentQuery(query);
		startTransition(() => router.replace(buildHref(query)));
	}, SEARCH_DEBOUNCE_MILLISECONDS);

	function changeSearchText(text: string) {
		setSearchText(text);
		updateUrlQuery(text);
	}

	return { searchText, changeSearchText, isPending };
}

export { type SearchHrefBuilder, useUrlSearchText };
