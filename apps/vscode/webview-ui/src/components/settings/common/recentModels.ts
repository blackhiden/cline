/**
 * Tracks the most recently selected model IDs so pickers can surface them
 * above the full (often very long) model list.
 *
 * Persisted in `localStorage` because this is purely a webview convenience:
 * it never needs to reach the extension host, and it should survive webview
 * reloads. Reads/writes are defensive because `localStorage` can be
 * unavailable or throw (private mode, quota, non-browser test envs).
 */

export const MAX_RECENT_MODELS = 5

const STORAGE_KEY = "cline.recentModelIds"

function safeStorage(): Storage | undefined {
	try {
		return typeof localStorage === "undefined" ? undefined : localStorage
	} catch {
		return undefined
	}
}

/** Reads the persisted recent model IDs, newest first. */
export function readRecentModelIds(): string[] {
	const storage = safeStorage()
	if (!storage) {
		return []
	}
	try {
		const raw = storage.getItem(STORAGE_KEY)
		if (!raw) {
			return []
		}
		const parsed: unknown = JSON.parse(raw)
		if (!Array.isArray(parsed)) {
			return []
		}
		return parsed.filter((id): id is string => typeof id === "string" && id.length > 0)
	} catch {
		return []
	}
}

/**
 * Records `modelId` as the most recent selection and returns the updated
 * list (newest first, de-duplicated, capped at {@link MAX_RECENT_MODELS}).
 */
export function recordRecentModelId(modelId: string): string[] {
	const trimmed = modelId.trim()
	if (!trimmed) {
		return readRecentModelIds()
	}
	const next = [trimmed, ...readRecentModelIds().filter((id) => id !== trimmed)].slice(0, MAX_RECENT_MODELS)
	const storage = safeStorage()
	if (storage) {
		try {
			storage.setItem(STORAGE_KEY, JSON.stringify(next))
		} catch {
			// Ignore persistence failures; the in-memory list still updates.
		}
	}
	return next
}

/** Keeps only recent IDs that still exist in the current model list. */
export function filterRecentModelIds(recentIds: string[], availableIds: readonly string[]): string[] {
	const available = new Set(availableIds)
	return recentIds.filter((id) => available.has(id)).slice(0, MAX_RECENT_MODELS)
}
