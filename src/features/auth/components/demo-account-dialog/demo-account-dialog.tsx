'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { useRef } from 'react';
import { Button } from '@/shared/components/button';
import type { DemoAccount } from '@/features/auth/model/auth.types';
import { DEMO_LABELS_PATH } from '@/features/demo/model/demo.constants';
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
		guide,
		guideTitle,
		steps,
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
						Dane w aplikacji są fikcyjne, a baza jest resetowana co noc. Zaloguj
						się kontem testowym.
					</DialogPrimitive.Description>
					<dl className={credentials}>
						<dt className={credentialLabel}>E-mail</dt>
						<dd className={credentialValue}>{account.email}</dd>
						<dt className={credentialLabel}>Hasło</dt>
						<dd className={credentialValue}>{account.password}</dd>
					</dl>
					<section className={guide} aria-labelledby="demo-guide-title">
						<h3 id="demo-guide-title" className={guideTitle}>
							Jak przetestować skaner
						</h3>
						<ol className={steps}>
							<li>
								Na komputerze otwórz{' '}
								<a
									href={DEMO_LABELS_PATH}
									target="_blank"
									rel="noopener noreferrer"
									className={link}
								>
									etykiety testowe
								</a>{' '}
								albo je wydrukuj.
							</li>
							<li>
								Na telefonie zaloguj się tym samym kontem i na liście zwrotów
								naciśnij „Skanuj”.
							</li>
							<li>Skieruj aparat na etykietę.</li>
						</ol>
						<p className={hint}>
							Najlepiej użyć dwóch urządzeń. Bez telefonu w skanerze wybierz
							„Wpisz” i przepisz numer z etykiety.
						</p>
					</section>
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
