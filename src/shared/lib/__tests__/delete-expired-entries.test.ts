import { describe, expect, it } from 'vitest';
import { deleteExpiredEntries } from '@/shared/lib/delete-expired-entries';

describe('deleteExpiredEntries', () => {
	it('usuwa wpisy wygasłe i wygasające dokładnie teraz, zostawia ważne', () => {
		const nowMs = 1_000;
		const entries = new Map([
			['expired', { expiresAt: 999 }],
			['expiresNow', { expiresAt: 1_000 }],
			['valid', { expiresAt: 1_001 }],
		]);

		deleteExpiredEntries(entries, nowMs);

		expect([...entries.keys()]).toEqual(['valid']);
	});
});
