'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { useRef } from 'react';
import { Button } from '@/shared/components/button';
import type { DemoAccount } from '@/features/auth/model/auth.types';
import { DEMO_LABELS_PATH } from './demo-account-dialog.constants';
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
	const fillButtonRef = useRef<HTMLButtonElement>(null);
	const {
		overlay,
		popup,
		title,
		description,
		credentials,
		credentialLabel,
		credentialValue,
		hint,
		link,
		actions,
	} = demoAccountDialogStyles;

	return (
		<DialogPrimitive.Root open={isOpen} onOpenChange={onOpenChange}>
			<DialogPrimitive.Portal>
				<DialogPrimitive.Backdrop className={overlay} />
				<DialogPrimitive.Popup className={popup} initialFocus={fillButtonRef}>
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
					<p className={hint}>
						Bez telefonu? W skanerze użyj „Wpisz” i wpisz numer z etykiety.{' '}
						<a
							href={DEMO_LABELS_PATH}
							target="_blank"
							rel="noopener noreferrer"
							className={link}
						>
							Etykiety do skanowania
						</a>
					</p>
					<div className={actions}>
						<DialogPrimitive.Close render={<Button variant="outline" />}>
							Zamknij
						</DialogPrimitive.Close>
						<Button ref={fillButtonRef} variant="accent" onClick={onFill}>
							Wypełnij formularz
						</Button>
					</div>
				</DialogPrimitive.Popup>
			</DialogPrimitive.Portal>
		</DialogPrimitive.Root>
	);
}
