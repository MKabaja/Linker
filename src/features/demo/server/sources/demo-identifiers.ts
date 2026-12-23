import 'server-only';
import { isInpostReturnNumber } from '@/features/returns/utils/reading/carrier';
import { digits, type Random } from '@/shared/lib/random-sequence-generator';

type PackageFactory = {
	courierCode: string;
	createNumber: (random: Random) => string;
};

const packageFactories: PackageFactory[] = [
	{ courierCode: 'paczkomaty', createNumber: createInpostNumber },
	{ courierCode: 'inpostkurier', createNumber: createInpostNumber },
	{ courierCode: 'dpd', createNumber: (random) => `${digits(random, 13)}U` },
	{ courierCode: 'dhl', createNumber: (random) => `317${digits(random, 8)}` },
	{ courierCode: 'dhl', createNumber: (random) => `JJD${digits(random, 18)}` },
];

function createExternalOrderId(random: Random): string {
	const variant = random();

	if (variant < 0.4) {
		return createUuid(random);
	}

	return variant < 0.6 ? `${digits(random, 6)}x${digits(random, 5)}` : '';
}

function createInpostNumber(random: Random): string {
	const packageNumber = `6209996${digits(random, 17)}`;
	return isInpostReturnNumber(packageNumber)
		? createInpostNumber(random)
		: packageNumber;
}

function createUuid(random: Random): string {
	const hex = Array.from({ length: 32 }, () =>
		Math.floor(random() * 16).toString(16),
	).join('');

	return [
		hex.slice(0, 8),
		hex.slice(8, 12),
		hex.slice(12, 16),
		hex.slice(16, 20),
		hex.slice(20),
	].join('-');
}

export { createExternalOrderId, type PackageFactory, packageFactories };
