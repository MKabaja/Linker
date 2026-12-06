'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { Button } from '@/shared/components/button';
import type { DemoAccount } from '@/features/auth/model/auth.types';
import { demoAccountDialogStyles } from './demo-account-dialog.styles';

type DemoAccountDialogProps = {
	account: DemoAccount;
	isOpen: boolean;
	onOpenChange: (isOpen: boolean) => void;
	onFill: () => void;
};

export function DemoAccountDialog({
	account,
	isOpen,
	onOpenChange,
	onFill,
}: DemoAccountDialogProps) {
	const {
		overlay,
		popup,
		title,
		description,
		credentials,
		credentialLabel,
		credentialValue,
		actions,
	} = demoAccountDialogStyles;

	return (
		<DialogPrimitive.Root open={isOpen} onOpenChange={onOpenChange}>
			<DialogPrimitive.Portal>
				<DialogPrimitive.Backdrop className={overlay} />
				<DialogPrimitive.Popup className={popup}>
					<DialogPrimitive.Title className={title}>
						Wersja demonstracyjna
					</DialogPrimitive.Title>
					<DialogPrimitive.Description className={description}>
						Dane w aplikacji są fikcyjne, a baza jest resetowana codziennie.
						Zaloguj się kontem testowym.
					</DialogPrimitive.Description>
					<dl className={credentials}>
						<dt className={credentialLabel}>E-mail</dt>
						<dd className={credentialValue}>{account.email}</dd>
						<dt className={credentialLabel}>Hasło</dt>
						<dd className={credentialValue}>{account.password}</dd>
					</dl>
					<div className={actions}>
						<DialogPrimitive.Close render={<Button variant="outline" />}>
							Zamknij
						</DialogPrimitive.Close>
						<Button variant="accent" onClick={onFill}>
							Wypełnij formularz
						</Button>
					</div>
				</DialogPrimitive.Popup>
			</DialogPrimitive.Portal>
		</DialogPrimitive.Root>
	);
}
