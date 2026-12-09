'use client';

import { motion, type Transition } from 'motion/react';
import type { Route } from 'next';
import Link from 'next/link';
import { type MouseEvent, type ReactElement, useId, useState } from 'react';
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
	isActive: boolean;
};

type ReturnsSegmentOption =
	| ReturnsSegmentLinkOption
	| ReturnsSegmentElementOption;

type ReturnsSegmentNavProps = {
	label: string;
	options: ReturnsSegmentOption[];
};

type SegmentSelection = {
	key: string | undefined;
	activeKey: string | undefined;
};

const indicatorTransition: Transition = {
	type: 'spring',
	bounce: 0.15,
	duration: 0.35,
};

export function ReturnsSegmentNav({ label, options }: ReturnsSegmentNavProps) {
	const {
		root,
		label: labelText,
		segments,
		option,
		indicator,
	} = returnsSegmentNavStyles;
	const indicatorId = useId();
	const activeKey = options.find(({ isActive }) => isActive)?.key;
	const [selection, setSelection] = useState<SegmentSelection>({
		key: activeKey,
		activeKey,
	});

	if (selection.activeKey !== activeKey) {
		setSelection({ key: activeKey, activeKey });
	}

	function selectOnPlainClick(event: MouseEvent, key: string) {
		if (isPlainClick(event)) {
			setSelection({ key, activeKey });
		}
	}

	return (
		<div className={root}>
			<span aria-hidden className={labelText}>
				{label}
			</span>
			<nav aria-label={label} className={segments}>
				{options.map((segment) => (
					<span key={segment.key} className={option}>
						{segment.key === selection.key && (
							<motion.span
								aria-hidden
								layoutId={indicatorId}
								transition={indicatorTransition}
								className={indicator}
							/>
						)}
						{segment.kind === 'element' ? (
							segment.element
						) : (
							<Link
								href={segment.href}
								aria-current={segment.isActive ? 'page' : undefined}
								onClick={(event) => selectOnPlainClick(event, segment.key)}
								className={returnsSegmentNavOptionVariants({
									isActive: segment.key === selection.key,
								})}
							>
								{segment.label}
							</Link>
						)}
					</span>
				))}
			</nav>
		</div>
	);
}

function isPlainClick(event: MouseEvent): boolean {
	return (
		event.button === 0 &&
		!event.metaKey &&
		!event.ctrlKey &&
		!event.shiftKey &&
		!event.altKey
	);
}
