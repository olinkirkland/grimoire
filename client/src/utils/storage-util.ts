/**
 * The only place that touches localStorage. Reads return `unknown`: callers validate what they get.
 */

/** The saved characters of the world-driven app: a JSON array. Not shared with any legacy key. */
export const CHARACTERS_KEY = 'grimoire-worlds.characters';

/** The id of the character being made or last opened, so a reload resumes it. */
export const CURRENT_CHARACTER_KEY = 'grimoire-worlds.current-character';

/** The single draft the app kept before it kept a list. Read once, moved into the list, then removed. */
export const DRAFT_CHARACTER_KEY = 'grimoire-worlds.draft-character';

/** The creation page each saved character was last on: an object of character id to page. Kept apart from the characters. */
export const LAST_PAGES_KEY = 'grimoire-worlds.last-pages';

export type StoredRead = { status: 'empty' } | { status: 'ok'; value: unknown } | { status: 'unreadable' };

function storage(): Storage | null {
    try {
        return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
        // Access can throw when storage is blocked (privacy settings, sandboxed frames).
        return null;
    }
}

function readJson(key: string): StoredRead {
    const raw = storage()?.getItem(key) ?? null;
    if (raw === null) return { status: 'empty' };
    try {
        return { status: 'ok', value: JSON.parse(raw) as unknown };
    } catch {
        return { status: 'unreadable' };
    }
}

/** Returns false when storage is unavailable or full. */
function writeRaw(key: string, raw: string): boolean {
    const store = storage();
    if (!store) return false;
    try {
        store.setItem(key, raw);
        return true;
    } catch {
        return false;
    }
}

export function readCharacters(): StoredRead {
    return readJson(CHARACTERS_KEY);
}

/** Saves the whole list. Returns false when storage is unavailable or full. */
export function writeCharacters(value: unknown[]): boolean {
    return writeRaw(CHARACTERS_KEY, JSON.stringify(value));
}

export function readCurrentCharacterId(): string | null {
    const raw = storage()?.getItem(CURRENT_CHARACTER_KEY) ?? null;
    return raw === null || raw === '' ? null : raw;
}

export function writeCurrentCharacterId(id: string | null) {
    if (id === null) storage()?.removeItem(CURRENT_CHARACTER_KEY);
    else writeRaw(CURRENT_CHARACTER_KEY, id);
}

export function readDraftCharacter(): StoredRead {
    return readJson(DRAFT_CHARACTER_KEY);
}

export function clearDraftCharacter() {
    storage()?.removeItem(DRAFT_CHARACTER_KEY);
}

export function readLastPages(): StoredRead {
    return readJson(LAST_PAGES_KEY);
}

export function writeLastPages(value: Record<string, unknown>): boolean {
    return writeRaw(LAST_PAGES_KEY, JSON.stringify(value));
}

/** The worlds the player made or imported: a JSON array of world documents, valid or not. The default world is never stored. */
export const WORLDS_KEY = 'grimoire-worlds.worlds';

/** The id of the active world, the one new characters are made in. */
export const ACTIVE_WORLD_KEY = 'grimoire-worlds.active-world';

export function readWorlds(): StoredRead {
    return readJson(WORLDS_KEY);
}

/** Saves the whole library. Returns false when storage is unavailable or full. */
export function writeWorlds(value: unknown[]): boolean {
    return writeRaw(WORLDS_KEY, JSON.stringify(value));
}

export function readActiveWorldId(): string | null {
    const raw = storage()?.getItem(ACTIVE_WORLD_KEY) ?? null;
    return raw === null || raw === '' ? null : raw;
}

export function writeActiveWorldId(id: string) {
    writeRaw(ACTIVE_WORLD_KEY, id);
}

/** The app settings (theme, …): a JSON object. */
export const SETTINGS_KEY = 'grimoire-worlds.settings';

export function readSettings(): StoredRead {
    return readJson(SETTINGS_KEY);
}

/** Returns false when storage is unavailable or full. */
export function writeSettings(value: Record<string, unknown>): boolean {
    return writeRaw(SETTINGS_KEY, JSON.stringify(value));
}

/** About how many bytes a key's value takes in storage (two per UTF-16 code unit, as browsers count); 0 when unset. */
export function storedBytes(key: string): number {
    const raw = storage()?.getItem(key) ?? null;
    return raw === null ? 0 : raw.length * 2;
}
