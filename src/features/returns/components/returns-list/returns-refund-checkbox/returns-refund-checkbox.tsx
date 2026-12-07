'use client';

import { useOptimistic, useTransition } from 'react';
import { toast } from 'sonner';
import { Checkbox } from '@/shared/components/checkbox';
import { setReturnRefundAction } from '@/features/returns/actions';
import { returnsRefundCheckboxStyles } from './returns-refund-checkbox.styles';

type ReturnsRefundCheckboxProps = {
	returnId: number;
	orderId: number;
	isIssued: boolean;
	title: string | undefined;
};

type FailedStatus = 'notFound' | 'deleted' | 'invalid';

type MessageByFailedStatus = Record<FailedStatus, string>;

const SAVE_ERROR_MESSAGE = 'Nie udało się zapisać zwrotu płatności.';

const messageByFailedStatus: MessageByFailedStatus = {
	notFound: 'Ten zwrot już nie istnieje.',
	deleted: 'Ten zwrot został usunięty i nie można go zmienić.',
	invalid: 'Nie udało się zapisać: niepoprawne dane.',
};

export function ReturnsRefundCheckbox({
	returnId,
	orderId,
	isIssued,
	title,
}: ReturnsRefundCheckboxProps) {
	const [isSaving, startTransition] = useTransition();
	const [shownIsIssued, showIsIssued] = useOptimistic(isIssued);

	function changeIsIssued(nextIsIssued: boolean) {
		startTransition(async () => {
			showIsIssued(nextIsIssued);

			try {
				const result = await setReturnRefundAction({
					returnId,
					isIssued: nextIsIssued,
				});

				if (result.status !== 'updated') {
					toast.error(messageByFailedStatus[result.status]);
				}
			} catch {
				toast.error(SAVE_ERROR_MESSAGE);
			}
		});
	}

	return (
		<span className={returnsRefundCheckboxStyles.root} title={title}>
			<Checkbox
				checked={shownIsIssued}
				disabled={isSaving}
				aria-label={`Zwrócono płatność, zamówienie ${orderId}`}
				onChange={(event) => changeIsIssued(event.currentTarget.checked)}
			/>
		</span>
	);
}
