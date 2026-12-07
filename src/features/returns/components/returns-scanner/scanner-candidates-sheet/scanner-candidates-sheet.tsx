import { useState } from 'react';
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from '@/shared/components/sheet';
import { useCandidateProducts } from './use-candidate-products';
import type { SearchCandidate } from '@/features/returns/model/scanning/order-search.types';
import { estimateMatchConfidence } from '@/features/returns/utils/matching/match-confidence';
import { scannerSheetStyles } from '../scanner-sheet.styles';
import { ScannerCandidateCard } from './scanner-candidates-sheet.candidate-card';
import { scannerCandidatesSheetStyles } from './scanner-candidates-sheet.styles';

const MAX_VISIBLE_CANDIDATES = 3;

type ScannerCandidatesSheetProps = {
	isOpen: boolean;
	candidates: SearchCandidate[];
	onOpenChange: (isOpen: boolean) => void;
	onPick: (candidate: SearchCandidate) => void;
};

/**
 * Panel z 2–3 zamówieniami, które pasują do tropów: szansa w procentach, powody i produkty do sprawdzenia.
 *
 * @remarks
 * Panel zajmuje najwyżej ~60% wysokości, a naraz rozwinięte są produkty tylko jednego kandydata, więc górna część
 * podglądu aparatu zostaje widoczna. Zamówienie z już przyjętym zwrotem ma czerwony znacznik z datą i osobą.
 */
export function ScannerCandidatesSheet({
	isOpen,
	candidates,
	onOpenChange,
	onPick,
}: ScannerCandidatesSheetProps) {
	const { candidatesContent } = scannerCandidatesSheetStyles;
	const { list } = scannerSheetStyles;
	const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
	const { productsByOrderId, loadProducts } = useCandidateProducts();
	const visibleCandidates = candidates.slice(0, MAX_VISIBLE_CANDIDATES);
	const confidences = estimateMatchConfidence(visibleCandidates);

	function toggleProducts(orderId: number) {
		if (expandedOrderId === orderId) {
			setExpandedOrderId(null);
			return;
		}
		setExpandedOrderId(orderId);
		loadProducts(orderId);
	}

	return (
		<Sheet open={isOpen} onOpenChange={onOpenChange}>
			<SheetContent side="bottom" className={candidatesContent}>
				<SheetHeader>
					<SheetTitle>Wybierz zamówienie</SheetTitle>
					<SheetDescription>
						Aparat dalej szuka. Sprawdź produkty i wybierz zamówienie.
					</SheetDescription>
				</SheetHeader>
				{visibleCandidates.length > 0 ? (
					<ul className={list}>
						{visibleCandidates.map((candidate, index) => (
							<ScannerCandidateCard
								key={candidate.orderId}
								candidate={candidate}
								confidence={confidences[index]}
								isExpanded={expandedOrderId === candidate.orderId}
								productsState={productsByOrderId[candidate.orderId]}
								onToggleProducts={() => toggleProducts(candidate.orderId)}
								onRetryProducts={() => loadProducts(candidate.orderId)}
								onPick={() => onPick(candidate)}
							/>
						))}
					</ul>
				) : (
					<p className={list}>Brak kandydatów.</p>
				)}
			</SheetContent>
		</Sheet>
	);
}
