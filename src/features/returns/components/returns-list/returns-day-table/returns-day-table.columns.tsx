'use client';

import { cn } from 'cn';
import { ChevronsLeftRight, ChevronsRightLeft } from 'lucide-react';
import { createContext, type ReactNode, use } from 'react';
import { z } from 'zod';
import { useLocalStorageValue } from '@/shared/hooks/use-local-storage-value';
import { parseJsonOrNull } from '@/shared/lib/parse-json';
import {
	RETURNS_TABLE_COLUMNS,
	type ReturnsTableColumn,
} from './returns-day-table.constants';
import { returnsDayTableColumnStyles } from './returns-day-table.styles';

type CollapsedColumns = {
	isCollapsed: (column: ReturnsTableColumn) => boolean;
	toggle: (column: ReturnsTableColumn) => void;
};

type CollapsibleColumnsProviderProps = { children: ReactNode };

type CollapsibleHeaderCellProps = {
	column: ReturnsTableColumn;
	label: string;
	className?: string;
};

type CollapsibleBodyCellProps = {
	column: ReturnsTableColumn;
	className?: string;
	title?: string;
	isFocusableWhenCollapsed?: boolean;
	children: ReactNode;
};

const COLLAPSED_COLUMNS_STORAGE_KEY = 'returns-table:collapsed-columns';

const collapsedColumnsSchema = z.array(z.enum(RETURNS_TABLE_COLUMNS)).catch([]);

const CollapsedColumnsContext = createContext<CollapsedColumns | null>(null);

function CollapsibleColumnsProvider({
	children,
}: CollapsibleColumnsProviderProps) {
	const [storedValue, setStoredValue] = useLocalStorageValue(
		COLLAPSED_COLUMNS_STORAGE_KEY,
	);
	const collapsedColumns = readCollapsedColumns(storedValue);

	function toggle(column: ReturnsTableColumn) {
		const nextColumns = collapsedColumns.includes(column)
			? collapsedColumns.filter((collapsed) => collapsed !== column)
			: [...collapsedColumns, column];

		setStoredValue(nextColumns.length > 0 ? JSON.stringify(nextColumns) : null);
	}

	return (
		<CollapsedColumnsContext
			value={{
				isCollapsed: (column) => collapsedColumns.includes(column),
				toggle,
			}}
		>
			{children}
		</CollapsedColumnsContext>
	);
}

function CollapsibleHeaderCell({
	column,
	label,
	className,
}: CollapsibleHeaderCellProps) {
	const { isCollapsed, toggle } = useCollapsedColumns();
	const { headerCell, headerButton, headerIcon, collapsedHeaderCell } =
		returnsDayTableColumnStyles;
	const isColumnCollapsed = isCollapsed(column);
	const Icon = isColumnCollapsed ? ChevronsLeftRight : ChevronsRightLeft;

	return (
		<th
			scope="col"
			className={cn(
				headerCell,
				isColumnCollapsed && collapsedHeaderCell,
				className,
			)}
		>
			<button
				type="button"
				aria-expanded={!isColumnCollapsed}
				title={isColumnCollapsed ? `Rozwiń: ${label}` : `Zwiń: ${label}`}
				onClick={() => toggle(column)}
				className={headerButton}
			>
				<span className={isColumnCollapsed ? 'sr-only' : undefined}>
					{label}
				</span>
				<Icon aria-hidden className={headerIcon} />
			</button>
		</th>
	);
}

function CollapsibleBodyCell({
	column,
	className,
	title,
	isFocusableWhenCollapsed = false,
	children,
}: CollapsibleBodyCellProps) {
	const { isCollapsed } = useCollapsedColumns();
	const { collapsedCell, collapsedContent } = returnsDayTableColumnStyles;
	const isColumnCollapsed = isCollapsed(column);

	if (!isColumnCollapsed) {
		return (
			<td className={className} title={title}>
				{children}
			</td>
		);
	}

	return (
		<td className={cn(className, collapsedCell)}>
			<div inert={!isFocusableWhenCollapsed} className={collapsedContent}>
				{children}
			</div>
		</td>
	);
}

function useCollapsedColumns(): CollapsedColumns {
	const collapsedColumns = use(CollapsedColumnsContext);

	if (!collapsedColumns) {
		throw new Error(
			'Kolumny tabeli zwrotów wymagają CollapsibleColumnsProvider.',
		);
	}

	return collapsedColumns;
}

function readCollapsedColumns(
	storedValue: string | null,
): ReturnsTableColumn[] {
	return storedValue === null
		? []
		: collapsedColumnsSchema.parse(parseJsonOrNull(storedValue));
}

export {
	CollapsibleBodyCell,
	CollapsibleColumnsProvider,
	CollapsibleHeaderCell,
};
