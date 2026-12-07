import type { ExistingReturn } from '@/features/returns/model/scanning/order-search.types';
import { formatWarsawDateTime } from '@/shared/lib/warsaw-time';
import { scannerExistingReturnNoteStyles } from './scanner-existing-return-note.styles';

type ScannerExistingReturnNoteProps = { existingReturn: ExistingReturn };

export function ScannerExistingReturnNote({
	existingReturn,
}: ScannerExistingReturnNoteProps) {
	const { deletedAt, deletedByName, receivedAt, receivedByName } =
		existingReturn;

	return (
		<span className={scannerExistingReturnNoteStyles.existingReturn}>
			Zwrot przyjęty {formatWarsawDateTime(new Date(receivedAt))} przez{' '}
			{receivedByName}
			{deletedAt &&
				`, usunięty ${formatWarsawDateTime(new Date(deletedAt))} przez ${deletedByName ?? '—'}`}
		</span>
	);
}
