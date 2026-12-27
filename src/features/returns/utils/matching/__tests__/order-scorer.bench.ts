import { bench, describe } from 'vitest';
import type { TraceQuery } from '@/features/returns/model/scanning/traces.types';
import { INPOST_PREFIX } from '@/features/returns/testing/label-codes.constants';
import { SCORING_OPTIONS } from '@/features/returns/testing/scoring.constants';
import { generateOrders } from '@/features/returns/utils/matching/__tests__/fixtures.test-helper';
import { scoreOrders } from '@/features/returns/utils/matching/order-scorer';
import {
	parseNameMask,
	parseNumberRead,
	parsePhoneMask,
} from '@/features/returns/utils/matching/pattern-parser';

const orders = generateOrders(15_000, 7);

const traces: TraceQuery[] = [
	{
		id: 'p1',
		kind: 'package',
		pattern: parseNumberRead(`${INPOST_PREFIX}61234567890166`),
	},
	{ id: 'p2', kind: 'package', pattern: parseNumberRead('1012345678901U') },
	{ id: 'p3', kind: 'package', pattern: parseNumberRead(INPOST_PREFIX) },
	{
		id: 'p4',
		kind: 'package',
		pattern: parseNumberRead('%0012345678901234567'),
	},
	{ id: 'o1', kind: 'orderId', pattern: parseNumberRead('312345678') },
	{ id: 'e1', kind: 'externalId', pattern: parseNumberRead('1234X567890') },
	{ id: 'z1', kind: 'postcode', pattern: parseNumberRead('31123') },
	{ id: 't1', kind: 'phone', ...parsePhoneMask('7320***83') },
	{ id: 't2', kind: 'phone', ...parsePhoneMask('732******3') },
	{ id: 't3', kind: 'phone', ...parsePhoneMask('*******83') },
	{ id: 'n1', kind: 'name', prefixes: parseNameMask('m*** ka***') },
	{ id: 'n2', kind: 'name', prefixes: parseNameMask('a*** n***') },
];

describe('scoreOrders', () => {
	bench('15 tys. zamówień × 12 tropów', () => {
		scoreOrders(traces, orders, SCORING_OPTIONS);
	});
});
