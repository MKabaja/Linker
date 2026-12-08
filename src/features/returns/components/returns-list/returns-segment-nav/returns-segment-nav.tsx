import type { Route } from 'next';
import Link from 'next/link';
import {
	returnsSegmentNavOptionVariants,
	returnsSegmentNavStyles,
} from './returns-segment-nav.styles';

type ReturnsSegmentOption = {
	key: string;
	label: string;
	href: Route;
	isActive: boolean;
};

type ReturnsSegmentNavProps = {
	label: string;
	options: ReturnsSegmentOption[];
};

export function ReturnsSegmentNav({ label, options }: ReturnsSegmentNavProps) {
	const { root, label: labelText, segments } = returnsSegmentNavStyles;

	return (
		<div className={root}>
			<span aria-hidden className={labelText}>
				{label}
			</span>
			<nav aria-label={label} className={segments}>
				{options.map(({ key, label: optionLabel, href, isActive }) => (
					<Link
						key={key}
						href={href}
						aria-current={isActive ? 'page' : undefined}
						className={returnsSegmentNavOptionVariants({ isActive })}
					>
						{optionLabel}
					</Link>
				))}
			</nav>
		</div>
	);
}
