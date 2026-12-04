type Expiring = { expiresAt: number };

/**
 * Usuwa z mapy wpisy, których `expiresAt` minął (także równy `nowMs`).
 */
export function deleteExpiredEntries<Key, Entry extends Expiring>(
	entries: Map<Key, Entry>,
	nowMs: number,
): void {
	for (const [key, { expiresAt }] of entries) {
		if (nowMs >= expiresAt) {
			entries.delete(key);
		}
	}
}
