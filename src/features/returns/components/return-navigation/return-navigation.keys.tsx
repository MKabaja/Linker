'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import type { ReturnNeighbors } from '@/features/returns/model/returns/returns.types';
import type { ReturnsListSearch } from '@/features/returns/utils/returns/returns-list-query';

type ReturnNavigationKeysProps = ReturnNeighbors & {
	listSearch: ReturnsListSearch;
};

const TEXT_FIELD_SELECTOR =
	'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
const OPEN_DIALOG_SELECTOR =
	'[role="dialog"], [role="alertdialog"], dialog[open]';

export function ReturnNavigationKeys({
	previousReturnId,
	nextReturnId,
	listSearch,
}: ReturnNavigationKeysProps) {
	const router = useRouter();

	useEffect(() => {
		function handleKeyDown(event: KeyboardEvent) {
			if (!isPlainArrowKey(event) || isInteractionBlocked(event)) {
				return;
			}

			const targetReturnId =
				event.key === 'ArrowLeft' ? previousReturnId : nextReturnId;

			if (targetReturnId !== null) {
				router.push(`/returns/${targetReturnId}${listSearch}`);
			}
		}

		window.addEventListener('keydown', handleKeyDown);

		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [router, previousReturnId, nextReturnId, listSearch]);

	return null;
}

function isPlainArrowKey(event: KeyboardEvent): boolean {
	return (
		(event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
		!event.altKey &&
		!event.ctrlKey &&
		!event.metaKey &&
		!event.shiftKey
	);
}

function isInteractionBlocked(event: KeyboardEvent): boolean {
	const { target } = event;

	return (
		event.defaultPrevented ||
		(target instanceof Element &&
			target.closest(TEXT_FIELD_SELECTOR) !== null) ||
		document.querySelector(OPEN_DIALOG_SELECTOR) !== null
	);
}
