import { cn } from 'cn';
import Link from 'next/link';
import { describeNotice, type NoticeInput } from '../scan-messages';
import { scannerGlassStyles } from '../scanner-glass.styles';
import { scannerNoticeStyles } from './scanner-notice.styles';

type ScannerNoticeProps = NoticeInput & { onRetry: () => void };

export function ScannerNotice({ onRetry, ...noticeInput }: ScannerNoticeProps) {
	const { centerNotice } = scannerNoticeStyles;
	const { glassButton, glassButtonAccent } = scannerGlassStyles;
	const notice = describeNotice(noticeInput);

	if (!notice) {
		return null;
	}

	return (
		<div className={centerNotice} role="alert">
			<p>{notice.message}</p>
			{notice.action === 'retry' && (
				<button
					type="button"
					className={cn(glassButton, glassButtonAccent)}
					onClick={onRetry}
				>
					Spróbuj ponownie
				</button>
			)}
			{notice.action === 'login' && (
				<Link href="/login" className={cn(glassButton, glassButtonAccent)}>
					Zaloguj się
				</Link>
			)}
		</div>
	);
}
