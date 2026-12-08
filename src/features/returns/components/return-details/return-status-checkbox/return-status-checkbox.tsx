'use client';

import { useId, useOptimistic, useState, useTransition } from 'react';
import { Checkbox } from '@/shared/components/checkbox';
import { returnStatusCheckboxStyles } from './return-status-checkbox.styles';

type StatusChange = { returnId: number; isIssued: boolean };

type FailedStatus = 'notFound' | 'deleted' | 'invalid';

type StatusChangeResult = { status: 'updated' | FailedStatus };

type StatusSaveAction = (change: StatusChange) => Promise<StatusChangeResult>;

type ReturnStatusCheckboxProps = {
	returnId: number;
	label: string;
	isIssued: boolean;
	isDisabled: boolean;
	issuedLabel: string | null;
	saveAction: StatusSaveAction;
};

type MessageByFailedStatus = Record<FailedStatus, string>;

const messageByFailedStatus: MessageByFailedStatus = {
	notFound: 'Ten zwrot już nie istnieje.',
	deleted: 'Ten zwrot został usunięty i nie można go zmienić.',
	invalid: 'Nie udało się zapisać: niepoprawne dane.',
};

export function ReturnStatusCheckbox({
	returnId,
	label,
	isIssued,
	isDisabled,
	issuedLabel,
	saveAction,
}: ReturnStatusCheckboxProps) {
	const {
		root,
		field,
		label: labelText,
		status,
		error,
	} = returnStatusCheckboxStyles;
	const checkboxId = useId();
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [isSaving, startTransition] = useTransition();
	const [shownIsIssued, showIsIssued] = useOptimistic(isIssued);

	function changeIsIssued(nextIsIssued: boolean) {
		startTransition(async () => {
			showIsIssued(nextIsIssued);
			const result = await saveAction({ returnId, isIssued: nextIsIssued });

			setErrorMessage(
				result.status === 'updated'
					? null
					: messageByFailedStatus[result.status],
			);
		});
	}

	return (
		<div className={root}>
			<label htmlFor={checkboxId} className={field}>
				<Checkbox
					id={checkboxId}
					checked={shownIsIssued}
					disabled={isSaving || isDisabled}
					onChange={(event) => changeIsIssued(event.currentTarget.checked)}
				/>
				<span className={labelText}>{label}</span>
			</label>
			<p className={status} aria-live="polite">
				{isSaving ? 'Zapisywanie…' : isIssued && issuedLabel}
			</p>
			{errorMessage && (
				<p role="alert" className={error}>
					{errorMessage}
				</p>
			)}
		</div>
	);
}
