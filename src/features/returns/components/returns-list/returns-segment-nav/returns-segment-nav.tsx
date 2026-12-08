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
	return (
		<nav aria-label={label} className={returnsSegmentNavStyles.root}>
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
	);
}
