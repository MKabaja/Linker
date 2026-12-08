import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/shared/components/button';
import { cn } from '@/shared/lib/utils';
import { paginationStyles } from './pagination.styles';

type PageHrefBuilder = (page: number) => Route;

type PaginationProps = {
	label: string;
	page: number;
	pageCount: number;
	countLabel: string;
	hrefForPage: PageHrefBuilder;
};

type PageLinkProps = { href: Route | null; children: ReactNode };

export function Pagination({
	label,
	page,
	pageCount,
	countLabel,
	hrefForPage,
}: PaginationProps) {
	const { nav, summary, links } = paginationStyles;

	return (
		<nav aria-label={label} className={nav}>
			<p className={summary}>
				Strona {page} z {pageCount} · {countLabel}
			</p>
			<div className={links}>
				<PageLink href={page > 1 ? hrefForPage(page - 1) : null}>
					Poprzednia
				</PageLink>
				<PageLink href={page < pageCount ? hrefForPage(page + 1) : null}>
					Następna
				</PageLink>
			</div>
		</nav>
	);
}

function PageLink({ href, children }: PageLinkProps) {
	const className = cn(
		buttonVariants({ variant: 'outline', size: 'sm' }),
		paginationStyles.link,
	);

	if (href === null) {
		return (
			<span aria-disabled="true" className={className}>
				{children}
			</span>
		);
	}

	return (
		<Link href={href} className={className}>
			{children}
		</Link>
	);
}
