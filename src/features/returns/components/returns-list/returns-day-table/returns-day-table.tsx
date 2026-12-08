import Link from 'next/link';
import { BaseLinkerOrderLink } from '@/features/returns/components/baselinker-order-link';
import { CopyableOrderValue } from '@/features/returns/components/copyable-order-value';
import { ReturnKindChip } from '@/features/returns/components/return-kind-chip';
import { ReturnedProducts } from '@/features/returns/components/returns-list/returned-products';
import { ReturnsRefundCheckbox } from '@/features/returns/components/returns-list/returns-refund-checkbox';
import { Reveal } from '@/shared/components/reveal';
import type { ImageUrlByItemId } from '@/features/returns/model/returns/product-images.types';
import type {
	RefundByReturnId,
	ReturnCorrection,
	ReturnRecord,
	ReturnRefund,
} from '@/features/returns/model/returns/returns.types';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
import { toReturnsListSearch } from '@/features/returns/utils/returns/returns-list-query';
import {
	formatWarsawDateTime,
	formatWarsawTime,
} from '@/shared/lib/warsaw-time';
import {
	correctionPillVariants,
	returnsDayTableStyles,
} from './returns-day-table.styles';

type ReturnsDayTableProps = {
	returns: ReturnRecord[];
	listScope: ReturnsListScope;
	imageUrlByItemIdPromise: Promise<ImageUrlByItemId>;
	refundByReturnId: RefundByReturnId | null;
};

type CorrectionCellProps = { correction: ReturnCorrection | null };

const columnLabels = [
	'Zamówienie',
	'Produkty',
	'Rodzaj',
	'Sztuki',
	'Korekta',
	'ZO',
	'WMS',
	'Źródło',
];

const refundColumnLabel = 'Zwrócono płatność';

const noteColumnLabel = 'Notatka';

export function ReturnsDayTable({
	returns,
	listScope,
	imageUrlByItemIdPromise,
	refundByReturnId,
}: ReturnsDayTableProps) {
	const {
		wrapper,
		tableElement,
		caption,
		head,
		headerCell,
		bodyRow,
		bodyCell,
		timeCell,
		rowLink,
		interactive,
		codeCell,
		productsCell,
		quantityCell,
		correctionCell,
		refundCell,
		noteCell,
		importMark,
		empty,
	} = returnsDayTableStyles;

	if (returns.length === 0) {
		return <p className={empty}>{describeEmptyList(listScope)}</p>;
	}

	const isDayRange = listScope.range === 'day';
	const formatReceivedAt = isDayRange ? formatWarsawTime : formatWarsawDateTime;

	return (
		<div className={wrapper}>
			<table className={tableElement}>
				<caption className={caption}>
					{isDayRange
						? 'Zwroty przyjęte w wybranym dniu'
						: 'Zwroty przyjęte w wybranym zakresie'}
				</caption>
				<thead className={head}>
					<tr>
						{[isDayRange ? 'Godzina' : 'Data', ...columnLabels].map((label) => (
							<th key={label} scope="col" className={headerCell}>
								{label}
							</th>
						))}
						{refundByReturnId && (
							<th scope="col" className={`${headerCell} ${refundCell}`}>
								{refundColumnLabel}
							</th>
						)}
						<th scope="col" className={headerCell}>
							{noteColumnLabel}
						</th>
					</tr>
				</thead>
				<tbody>
					{returns.map((returnRecord, rowIndex) => (
						<Reveal
							as="tr"
							order={rowIndex}
							key={returnRecord.id}
							className={bodyRow}
						>
							<td className={`${bodyCell} ${timeCell}`}>
								<Link
									href={`/returns/${returnRecord.id}${toReturnsListSearch(listScope)}`}
									className={rowLink}
								>
									{formatReceivedAt(returnRecord.createdAt)}
									<span className="sr-only">
										, szczegóły zwrotu zamówienia {returnRecord.orderId}
									</span>
								</Link>
							</td>
							<td className={bodyCell}>
								<span className={interactive}>
									<BaseLinkerOrderLink orderId={returnRecord.orderId} />
								</span>
							</td>
							<td className={`${bodyCell} ${productsCell}`}>
								<span className={interactive}>
									<ReturnedProducts
										items={returnRecord.items}
										imageUrlByItemIdPromise={imageUrlByItemIdPromise}
									/>
								</span>
							</td>
							<td className={bodyCell}>
								<ReturnKindChip kind={returnRecord.kind} />
							</td>
							<td className={`${bodyCell} ${quantityCell}`}>
								{formatQuantities(returnRecord)}
							</td>
							<td className={`${bodyCell} ${correctionCell}`}>
								<CorrectionPill correction={returnRecord.correction} />
							</td>
							<td className={`${bodyCell} ${codeCell}`}>
								<span className={interactive}>
									<CopyableOrderValue
										label="numer ZO"
										value={returnRecord.waproOrderNumber}
									/>
								</span>
							</td>
							<td className={`${bodyCell} ${codeCell}`}>
								<span className={interactive}>
									<CopyableOrderValue
										label="kod WMS"
										value={returnRecord.wmsCode}
										variant="mono"
									/>
								</span>
							</td>
							<td className={bodyCell}>{returnRecord.source}</td>
							{refundByReturnId && (
								<td className={`${bodyCell} ${refundCell}`}>
									<span className={interactive}>
										<ReturnsRefundCheckbox
											returnId={returnRecord.id}
											orderId={returnRecord.orderId}
											isIssued={returnRecord.id in refundByReturnId}
											title={formatRefundTitle(
												refundByReturnId[returnRecord.id],
											)}
										/>
									</span>
								</td>
							)}
							<td
								className={`${bodyCell} ${noteCell}`}
								title={returnRecord.note || undefined}
							>
								{returnRecord.receivedBy.id === null && (
									<span className={importMark}>Import</span>
								)}{' '}
								{returnRecord.note}
							</td>
						</Reveal>
					))}
				</tbody>
			</table>
		</div>
	);
}

function CorrectionPill({ correction }: CorrectionCellProps) {
	if (!correction) {
		return (
			<span
				role="img"
				aria-label="Brak korekty"
				className={correctionPillVariants({ state: 'missing' })}
			>
				Brak
			</span>
		);
	}

	const title = formatCorrectionTitle(correction);

	return (
		<span
			role="img"
			aria-label={title}
			title={title}
			className={correctionPillVariants({ state: 'issued' })}
		>
			Wystawiona
		</span>
	);
}

function formatCorrectionTitle({ at, byName }: ReturnCorrection): string {
	const title = `Korekta wystawiona ${formatWarsawDateTime(at)}`;

	return byName ? `${title}, ${byName}` : title;
}

function formatRefundTitle(
	refund: ReturnRefund | undefined,
): string | undefined {
	if (!refund) {
		return undefined;
	}

	const title = `Płatność zwrócona ${formatWarsawDateTime(refund.at)}`;

	return refund.byName ? `${title}, ${refund.byName}` : title;
}

function describeEmptyList({
	range,
	correction,
	refund,
	searchText,
}: ReturnsListScope): string {
	if (searchText !== '') {
		return `Brak zwrotów dla wyszukiwania „${searchText}”.`;
	}

	const period = range === 'day' ? 'tego dnia' : 'w wybranym zakresie';

	return correction === 'all' && refund === 'all'
		? `Brak zwrotów przyjętych ${period}.`
		: `Brak zwrotów ${period} dla wybranych filtrów.`;
}

function formatQuantities({ items }: ReturnRecord): string {
	const received = items.reduce((sum, item) => sum + item.quantityReceived, 0);
	const ordered = items.reduce((sum, item) => sum + item.quantityOrdered, 0);

	return `${received} / ${ordered}`;
}
