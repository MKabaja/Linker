import { LoginForm } from '@/features/auth/components/login-form';
import { GlowFrame } from '@/shared/components/glow-frame';
import type { DemoAccount } from '@/features/auth/model/auth.types';
import { loginCardStyles } from './login-card.styles';
import { LoginIllustration } from './login-illustration';

type LoginCardProps = { demoAccount: DemoAccount | null };

export function LoginCard({ demoAccount }: LoginCardProps) {
	const { frame, card, intro, logo, logoMark, formPanel, formTitle } =
		loginCardStyles;

	return (
		<GlowFrame className={frame}>
			<div className={card}>
				<div className={intro}>
					<p className={logo}>
						<span className={logoMark}>L</span>
						Linker
					</p>
					<LoginIllustration />
				</div>
				<section className={formPanel}>
					<h1 className={formTitle}>Zaloguj się</h1>
					<LoginForm demoAccount={demoAccount} />
				</section>
			</div>
		</GlowFrame>
	);
}
