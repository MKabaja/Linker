'use client';

import { useActionState, useState } from 'react';
import { DemoAccountDialog } from '@/features/auth/components/demo-account-dialog';
import { Button } from '@/shared/components/button';
import { Input } from '@/shared/components/input';
import { logIn } from '@/features/auth/actions';
import type {
	DemoAccount,
	LogInFormState,
} from '@/features/auth/model/auth.types';
import { loginFormStyles } from './login-form.styles';

type LoginFormProps = { demoAccount: DemoAccount | null };

type LoginFieldsProps = { filledAccount: DemoAccount | null };

const INITIAL_STATE: LogInFormState = { status: 'idle', email: '' };

export function LoginForm({ demoAccount }: LoginFormProps) {
	const [isDemoDialogOpen, setIsDemoDialogOpen] = useState(
		demoAccount !== null,
	);
	const [fillCount, setFillCount] = useState(0);
	const { demoButton } = loginFormStyles;

	function fillForm() {
		setFillCount((count) => count + 1);
		setIsDemoDialogOpen(false);
	}

	return (
		<>
			<LoginFields
				key={fillCount}
				filledAccount={fillCount > 0 ? demoAccount : null}
			/>
			{demoAccount && (
				<>
					<Button
						type="button"
						variant="link"
						className={demoButton}
						onClick={() => setIsDemoDialogOpen(true)}
					>
						Dane konta demo
					</Button>
					<DemoAccountDialog
						account={demoAccount}
						isOpen={isDemoDialogOpen}
						onOpenChange={setIsDemoDialogOpen}
						onFill={fillForm}
					/>
				</>
			)}
		</>
	);
}

function LoginFields({ filledAccount }: LoginFieldsProps) {
	const [state, formAction, isPending] = useActionState(logIn, INITIAL_STATE);
	const { form, field, label, error } = loginFormStyles;

	return (
		<form action={formAction} className={form}>
			<div className={field}>
				<label htmlFor="email" className={label}>
					E-mail
				</label>
				<Input
					id="email"
					name="email"
					type="email"
					autoComplete="username"
					defaultValue={state.email || filledAccount?.email}
					required
				/>
			</div>
			<div className={field}>
				<label htmlFor="password" className={label}>
					Hasło
				</label>
				<Input
					id="password"
					name="password"
					type="password"
					autoComplete="current-password"
					defaultValue={filledAccount?.password}
					required
				/>
			</div>
			{state.status === 'error' && (
				<p role="alert" className={error}>
					{state.message}
				</p>
			)}
			<Button type="submit" variant="accent" size="lg" disabled={isPending}>
				{isPending ? 'Logowanie…' : 'Zaloguj się'}
			</Button>
		</form>
	);
}
