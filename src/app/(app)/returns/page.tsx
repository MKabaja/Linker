import type { Route } from 'next';
import { ReturnsDaySummary } from '@/features/returns/components/returns-list/returns-day-summary';
import { ReturnsDayTable } from '@/features/returns/components/returns-list/returns-day-table';
import { ReturnsDayToolbar } from '@/features/returns/components/returns-list/returns-day-toolbar';
import { PageContent } from '@/shared/components/page-content';
import { PageHeader } from '@/shared/components/page-header';
import { Pagination } from '@/shared/components/pagination';
import { Reveal } from '@/shared/components/reveal';
import { requireUser } from '@/features/auth/server/services/current-user.service';
import { returnNounByPluralRule } from '@/features/returns/model/returns/returns-list.constants';
import type { ReturnsListScope } from '@/features/returns/model/returns/returns-list.types';
import {
	returnsListPageSchema,
	returnsListSearchParamsSchema,
} from '@/features/returns/model/returns/returns-page.schemas';
import { getReturnedItemImageUrls } from '@/features/returns/server/services/returns/return-item-images.service';
import {
	getReturnRefunds,
	getReturnsOfDay,
	getReturnsPage,
} from '@/features/returns/server/services/returns/returns.service';
import { toReturnsListSearchParams } from '@/features/returns/utils/returns/returns-list-query';
import { formatCount } from '@/shared/lib/format-count';
import { toWarsawDateKey } from '@/shared/lib/warsaw-time';

export default async function ReturnsPage(props: PageProps<'/returns'>) {
	const user = await requireUser();
	const searchParams = await props.searchParams;
	const now = new Date();
	const listScope = returnsListSearchParamsSchema.parse(searchParams);
	const isAdmin = user.role === 'admin';
	const isDayRange = listScope.range === 'day';
	const scope: ReturnsListScope = {
		...listScope,
		refund: isAdmin ? listScope.refund : 'all',
		date: isDayRange ? (listScope.date ?? toWarsawDateKey(now)) : undefined,
	};
	const dayReturns =
		isDayRange && scope.date
			? await getReturnsOfDay({ ...scope, date: scope.date })
			: null;
	const returnsPage = dayReturns
		? null
		: await getReturnsPage({
				scope,
				page: returnsListPageSchema.parse(searchParams).page,
				now,
			});
	const returns = dayReturns?.returns ?? returnsPage?.items ?? [];
	const refundByReturnId = isAdmin
		? await getReturnRefunds({
				returnIds: returns.map(({ id }) => id),
				viewerRole: user.role,
			})
		: null;
	const imageUrlByItemIdPromise = getReturnedItemImageUrls(returns);

	return (
		<Reveal as="section">
			<PageHeader title="Zwroty" />
			<ReturnsDayToolbar
				scope={scope}
				orderIds={returns.map(({ orderId }) => orderId)}
				canFilterRefunds={isAdmin}
			/>
			{dayReturns && (
				<div data-tour="returns-summary">
					<ReturnsDaySummary summary={dayReturns.summary} scope={scope} />
				</div>
			)}
			<PageContent data-tour="returns-table">
				<ReturnsDayTable
					returns={returns}
					listScope={scope}
					imageUrlByItemIdPromise={imageUrlByItemIdPromise}
					refundByReturnId={refundByReturnId}
				/>
				{returnsPage && returnsPage.totalCount > 0 && (
					<Pagination
						label="Stronicowanie zwrotów"
						page={returnsPage.page}
						pageCount={returnsPage.pageCount}
						countLabel={formatCount(
							returnsPage.totalCount,
							returnNounByPluralRule,
						)}
						hrefForPage={(page) => buildPageHref(scope, page)}
					/>
				)}
			</PageContent>
		</Reveal>
	);
}

function buildPageHref(scope: ReturnsListScope, page: number): Route {
	const params = toReturnsListSearchParams(scope);
	params.set('page', String(page));

	return `/returns?${params}`;
}
