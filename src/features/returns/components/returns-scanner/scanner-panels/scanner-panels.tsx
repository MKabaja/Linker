import type { SearchCandidate } from '@/features/returns/model/scanning/order-search.types';
import type {
	PendingReturnView,
	TypedNumberCandidate,
} from '@/features/returns/model/scanning/typed-number.types';
import type { TypedSearch } from '../manual-entry/manual-entry-steps';
import type { Panel } from '../returns-scanner.types';
import { ScannerCandidatesSheet } from '../scanner-candidates-sheet/scanner-candidates-sheet';
import { ScannerManualEntrySheet } from '../scanner-manual-entry-sheet/scanner-manual-entry-sheet';
import { ScannerPendingReturnsSheet } from '../scanner-pending-returns-sheet/scanner-pending-returns-sheet';
import { ScannerTypedCandidatesSheet } from '../scanner-typed-candidates-sheet/scanner-typed-candidates-sheet';

type ScannerPanelsProps = {
	panel: Panel;
	candidates: SearchCandidate[];
	typedSearch: TypedSearch;
	onPanelChange: (panel: Panel) => void;
	onSubmitManualEntry: (text: string) => Promise<string>;
	onPickCandidate: (candidate: SearchCandidate) => void;
	onPickTypedCandidate: (candidate: TypedNumberCandidate) => void;
	onPickPendingReturn: (pendingReturn: PendingReturnView) => void;
};

export function ScannerPanels({
	panel,
	candidates,
	typedSearch,
	onPanelChange,
	onSubmitManualEntry,
	onPickCandidate,
	onPickTypedCandidate,
	onPickPendingReturn,
}: ScannerPanelsProps) {
	return (
		<>
			<ScannerManualEntrySheet
				isOpen={panel === 'manual'}
				onOpenChange={(isOpen) => onPanelChange(isOpen ? 'manual' : 'none')}
				onSubmit={onSubmitManualEntry}
				onOpenPendingReturns={() => onPanelChange('pending')}
			/>
			<ScannerTypedCandidatesSheet
				isOpen={panel === 'typed'}
				candidates={typedSearch.candidates}
				suffix={typedSearch.suffix}
				onOpenChange={(isOpen) => onPanelChange(isOpen ? 'typed' : 'manual')}
				onPick={onPickTypedCandidate}
			/>
			<ScannerPendingReturnsSheet
				isOpen={panel === 'pending'}
				onOpenChange={(isOpen) => onPanelChange(isOpen ? 'pending' : 'manual')}
				onPick={onPickPendingReturn}
			/>
			<ScannerCandidatesSheet
				isOpen={panel === 'candidates'}
				candidates={candidates}
				onOpenChange={(isOpen) => onPanelChange(isOpen ? 'candidates' : 'none')}
				onPick={onPickCandidate}
			/>
		</>
	);
}
