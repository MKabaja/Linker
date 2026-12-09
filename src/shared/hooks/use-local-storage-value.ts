import { useSyncExternalStore } from 'react';

type LocalStorageValue = [
	value: string | null,
	setValue: (value: string | null) => void,
];

const LOCAL_CHANGE_EVENT = 'local-storage-change';

/**
 * Czyta i zapisuje tekst w `localStorage` pod kluczem `key`, z odświeżaniem po zmianie w innej karcie i w tej samej.
 *
 * @remarks
 * Na serwerze i przy pierwszym renderze po hydratacji zwraca `null`. Błędy dostępu do `localStorage`
 * (tryb prywatny, brak miejsca) są pomijane: wartość zostaje bez zmian. `null` usuwa klucz.
 */
export function useLocalStorageValue(key: string): LocalStorageValue {
	const value = useSyncExternalStore(
		subscribeToStorage,
		() => readStoredValue(key),
		() => null,
	);

	function setValue(nextValue: string | null) {
		try {
			if (nextValue === null) {
				localStorage.removeItem(key);
			} else {
				localStorage.setItem(key, nextValue);
			}
		} catch {
			return;
		}

		window.dispatchEvent(new Event(LOCAL_CHANGE_EVENT));
	}

	return [value, setValue];
}

function subscribeToStorage(onChange: () => void): () => void {
	window.addEventListener('storage', onChange);
	window.addEventListener(LOCAL_CHANGE_EVENT, onChange);

	return () => {
		window.removeEventListener('storage', onChange);
		window.removeEventListener(LOCAL_CHANGE_EVENT, onChange);
	};
}

function readStoredValue(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}
