/**
 * The only place that touches localStorage. Reads return `unknown`: callers validate what they get.
 */

/** The character in progress in the world-driven app. Not shared with any legacy key. */
export const DRAFT_CHARACTER_KEY = 'grimoire-worlds.draft-character';

export type StoredRead = { status: 'empty' } | { status: 'ok'; value: unknown } | { status: 'unreadable' };

function storage(): Storage | null {
    try {
        return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
        // Access can throw when storage is blocked (privacy settings, sandboxed frames).
        return null;
    }
}

export function readDraftCharacter(): StoredRead {
    const raw = storage()?.getItem(DRAFT_CHARACTER_KEY) ?? null;
    if (raw === null) return { status: 'empty' };
    try {
        return { status: 'ok', value: JSON.parse(raw) as unknown };
    } catch {
        return { status: 'unreadable' };
    }
}

/** Saves the draft. Returns false when storage is unavailable or full. */
export function writeDraftCharacter(value: unknown): boolean {
    const store = storage();
    if (!store) return false;
    try {
        store.setItem(DRAFT_CHARACTER_KEY, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}

export function clearDraftCharacter() {
    storage()?.removeItem(DRAFT_CHARACTER_KEY);
}
