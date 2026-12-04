import { ChevronDown, TriangleAlert } from 'lucide-react';
import type { CandidateProductsState } from './use-candidate-products';
import type { SearchCandidate } from '@/features/returns/model/order-search.types';
import type {
	ConfidenceLevel,
	MatchConfidence,
} from '@/features/returns/utils/match-confidence';
import { ScannerExistingReturnNote } from '../scanner-existing-return-note/scanner-existing-return-note';
import { scannerSheetStyles } from '../scanner-sheet.styles';
import { ScannerCandidateProducts } from './scanner-candidates-sheet.candidate-products';
import {
	confidenceBadgeVariants,
	scannerCandidatesSheetStyles,
} from './scanner-candidates-sheet.styles';

type LevelLabelByLevel = Record<ConfidenceLevel, string>;

const levelLabelByLevel: LevelLabelByLevel = {
	high: 'wysoka',
	medium: 'średnia',
	low: 'niska',
};

type ScannerCandidateCardProps = {
	candidate: SearchCandidate;
	confidence: MatchConfidence;
	isExpanded: boolean;
	productsState: CandidateProductsState | undefined;
	onToggleProducts: () => void;
	onRetryProducts: () => void;
	onPick: () => void;
};

/**
 * Karta kandydata: numer zamówienia, szansa w procentach, ostrzeżenie przy słabym dopasowaniu,
 * powody i rozwijana lista produktów. Wybór zapisuje zwrot dopiero po „Wybierz”.
 */
export function ScannerCandidateCard({
	candidate,
	confidence,
	isExpanded,
	productsState,
	onToggleProducts,
	onRetryProducts,
	onPick,
}: ScannerCandidateCardProps) {
	const {
		candidateCard,
		candidateReasons,
		weakNote,
		weakNoteIcon,
		candidateActions,
		productsToggle,
		productsToggleIcon,
		pickButton,
	} = scannerCandidatesSheetStyles;
	const { candidateHeader, candidateId } = scannerSheetStyles;
	const productsId = `candidate-products-${candidate.orderId}`;
	const reasons = candidate.reasons.map((reason) => reason.label).join(' · ');

	return (
		<li className={candidateCard}>
			<div className={candidateHeader}>
				<span className={candidateId}>{candidate.orderId}</span>
				<span className={confidenceBadgeVariants({ level: confidence.level })}>
					{confidence.percent}% · {levelLabelByLevel[confidence.level]}
				</span>
			</div>
			{candidate.existingReturn && (
				<ScannerExistingReturnNote existingReturn={candidate.existingReturn} />
			)}
			{confidence.weakEvidence && (
				<p className={weakNote}>
					<TriangleAlert className={weakNoteIcon} aria-hidden />
					Słabe dopasowanie: {confidence.weakEvidence}. Sprawdź produkty.
				</p>
			)}
			{reasons && <p className={candidateReasons}>{reasons}</p>}
			<div className={candidateActions}>
				<button
					type="button"
					className={productsToggle}
					aria-expanded={isExpanded}
					aria-controls={productsId}
					onClick={onToggleProducts}
				>
					<ChevronDown className={productsToggleIcon} aria-hidden />
					Produkty
				</button>
				<button type="button" className={pickButton} onClick={onPick}>
					Wybierz
				</button>
			</div>
			{isExpanded && (
				<ScannerCandidateProducts
					id={productsId}
					state={productsState}
					onRetry={onRetryProducts}
				/>
			)}
		</li>
	);
}
