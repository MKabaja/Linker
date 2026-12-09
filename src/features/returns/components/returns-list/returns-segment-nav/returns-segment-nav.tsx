import type { Route } from 'next';
import Link from 'next/link';
import { Fragment, type ReactElement } from 'react';
import {
	returnsSegmentNavOptionVariants,
	returnsSegmentNavStyles,
} from './returns-segment-nav.styles';

type ReturnsSegmentLinkOption = {
	kind: 'link';
	key: string;
	label: string;
	href: Route;
	isActive: boolean;
};

type ReturnsSegmentElementOption = {
	kind: 'element';
	key: string;
	element: ReactElement;
};

type ReturnsSegmentOption =
	| ReturnsSegmentLinkOption
	| ReturnsSegmentElementOption;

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
				{options.map((option) =>
					option.kind === 'element' ? (
						<Fragment key={option.key}>{option.element}</Fragment>
					) : (
						<Link
							key={option.key}
							href={option.href}
							aria-current={option.isActive ? 'page' : undefined}
							className={returnsSegmentNavOptionVariants({
								isActive: option.isActive,
							})}
						>
							{option.label}
						</Link>
					),
				)}
			</nav>
		</div>
	);
}
