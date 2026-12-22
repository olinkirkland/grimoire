/**
 * The only place that touches browser storage. Saved data (characters, worlds, last pages) lives in IndexedDB
 * (`idb.ts`); small UI prefs (Home sort) stay in localStorage. Reads return `unknown`: callers validate what they get.
 *
 * IndexedDB is asynchronous, so the app calls `loadStorage()` once before any store is made (App.vue shows a load
 * state meanwhile). That reads every saved value into memory; reads then come from memory. Each write updates memory
 * at once and is written through in order, one key at a time: writes made while one is in flight collapse into the
 * latest value, so a fast edit is never lost or written out of order. Values are kept as JSON text, as before.
 */
import { idbBackend, type KeyValueBackend } from './idb';

/** The saved characters of the world-driven app: a JSON array. */
export const CHARACTERS_KEY = 'grimoire-worlds.characters';

/** The id of the character being made or last opened, so a reload resumes it. Kept as plain text, not JSON. */
export const CURRENT_CHARACTER_KEY = 'grimoire-worlds.current-character';

/** The single draft the app kept before it kept a list. Read once, moved into the list, then removed. */
export const DRAFT_CHARACTER_KEY = 'grimoire-worlds.draft-character';

/** The creation page each saved character was last on: an object of character id to page. Kept apart from the characters. */
export const LAST_PAGES_KEY = 'grimoire-worlds.last-pages';

/** The worlds the player made or imported: a JSON array of world documents, valid or not. The default world is never stored. */
export const WORLDS_KEY = 'grimoire-worlds.worlds';

/** The keys kept in IndexedDB. They were once localStorage keys; those are removed on load (data is not copied). */
const DATABASE_KEYS = [CHARACTERS_KEY, CURRENT_CHARACTER_KEY, DRAFT_CHARACTER_KEY, LAST_PAGES_KEY, WORLDS_KEY];

export type StoredRead = { status: 'empty' } | { status: 'ok'; value: unknown } | { status: 'unreadable' };

/** `failed`: the database couldn't be read, so nothing may be written over it. `closed`: it is being deleted. */
type State = 'idle' | 'ready' | 'failed' | 'closed';

let backend: KeyValueBackend = idbBackend();
let state: State = 'idle';
let loading: Promise<void> | null = null;
/** Every saved value as last read or written: the text, or `null` for a value that isn't text (unreadable). */
const memory = new Map<string, string | null>();
/** What the database holds for each key, as far as this tab knows. */
const persisted = new Map<string, string | null>();
/** The last write of each key; the next one waits for it. */
const queues = new Map<string, Promise<boolean>>();

function localStore(): Storage | null {
    try {
        return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
        // Access can throw when storage is blocked (privacy settings, sandboxed frames).
        return null;
    }
}

/**
 * Reads the saved data into memory. Call once before making any store; later calls return the same promise.
 * Never rejects: when the database can't be read, reads say `unreadable` and every write fails (so nothing
 * is written over data that may still be there), and the stores tell the player saving failed.
 */
export function loadStorage(): Promise<void> {
    loading ??= (async () => {
        for (const key of DATABASE_KEYS) localStore()?.removeItem(key);
        try {
            const entries = await backend.entries();
            memory.clear();
            persisted.clear();
            for (const [key, value] of entries) {
                const text = typeof value === 'string' ? value : null;
                memory.set(key, text);
                persisted.set(key, text);
            }
            state = 'ready';
        } catch (error) {
            console.error('Saved data could not be read', error);
            state = 'failed';
        }
    })();
    return loading;
}

/** True once `loadStorage()` has finished (whether or not the database could be read). */
export function isStorageLoaded(): boolean {
    return state !== 'idle';
}

/** Deletes the whole database. Nothing more is written afterwards: reload the page to start again. */
export async function deleteStorage(): Promise<void> {
    state = 'closed';
    await Promise.allSettled([...queues.values()]);
    await backend.destroy();
    memory.clear();
    persisted.clear();
}

/** Uses another backend (tests use an in-memory one). Clears what was loaded; `ready` skips `loadStorage()`. */
export function setStorageBackend(next: KeyValueBackend, ready = false) {
    backend = next;
    memory.clear();
    persisted.clear();
    queues.clear();
    loading = ready ? Promise.resolve() : null;
    state = ready ? 'ready' : 'idle';
}

/** Waits for every write so far to finish (for tests and before leaving). */
export async function flushStorage(): Promise<void> {
    await Promise.allSettled([...queues.values()]);
}

/** The raw text kept for a key, or null when unset. For tests, which seed and read saved data as text. */
export function rawStored(key: string): string | null {
    return memory.get(key) ?? null;
}

/** Seeds or clears a key as if it had been loaded from the database. For tests only. */
export function seedStored(key: string, raw: string | null) {
    if (raw === null) {
        memory.delete(key);
        persisted.delete(key);
    } else {
        memory.set(key, raw);
        persisted.set(key, raw);
    }
}

function readText(key: string): string | null | undefined {
    return memory.has(key) ? memory.get(key) : undefined;
}

function readJson(key: string): StoredRead {
    if (state === 'failed') return { status: 'unreadable' };
    const raw = readText(key);
    if (raw === undefined) return { status: 'empty' };
    if (raw === null) return { status: 'unreadable' };
    try {
        return { status: 'ok', value: JSON.parse(raw) as unknown };
    } catch {
        return { status: 'unreadable' };
    }
}

async function flush(key: string): Promise<boolean> {
    const raw = memory.has(key) ? (memory.get(key) ?? null) : undefined;
    const known = persisted.has(key) ? persisted.get(key) : undefined;
    if (raw === known) return true;
    if (state !== 'ready') return false;
    try {
        if (raw === undefined || raw === null) await backend.delete(key);
        else await backend.set(key, raw);
        if (raw === undefined || raw === null) persisted.delete(key);
        else persisted.set(key, raw);
        return true;
    } catch (error) {
        console.error('Saved data could not be written', error);
        return false;
    }
}

/**
 * Sets (or with `null`, removes) a key in memory now and writes it to the database after any write of that key
 * still in flight. Resolves false when the write failed (storage unavailable, unreadable or full).
 */
function writeRaw(key: string, raw: string | null): Promise<boolean> {
    if (state !== 'ready') return Promise.resolve(false);
    if (raw === null) memory.delete(key);
    else memory.set(key, raw);
    const next = (queues.get(key) ?? Promise.resolve(true)).then(() => flush(key));
    queues.set(key, next);
    return next;
}

export function readCharacters(): StoredRead {
    return readJson(CHARACTERS_KEY);
}

/** Saves the whole list. Resolves false when storage is unavailable or full. */
export function writeCharacters(value: unknown[]): Promise<boolean> {
    return writeRaw(CHARACTERS_KEY, JSON.stringify(value));
}

export function readCurrentCharacterId(): string | null {
    const raw = state === 'ready' ? readText(CURRENT_CHARACTER_KEY) : undefined;
    return typeof raw === 'string' && raw !== '' ? raw : null;
}

export function writeCurrentCharacterId(id: string | null): Promise<boolean> {
    return writeRaw(CURRENT_CHARACTER_KEY, id);
}

export function readDraftCharacter(): StoredRead {
    return readJson(DRAFT_CHARACTER_KEY);
}

export function clearDraftCharacter(): Promise<boolean> {
    return writeRaw(DRAFT_CHARACTER_KEY, null);
}

export function readLastPages(): StoredRead {
    return readJson(LAST_PAGES_KEY);
}

export function writeLastPages(value: Record<string, unknown>): Promise<boolean> {
    return writeRaw(LAST_PAGES_KEY, JSON.stringify(value));
}

export function readWorlds(): StoredRead {
    return readJson(WORLDS_KEY);
}

/** Saves the whole library. Resolves false when storage is unavailable or full. */
export function writeWorlds(value: unknown[]): Promise<boolean> {
    return writeRaw(WORLDS_KEY, JSON.stringify(value));
}

/** About how many bytes a saved value takes, estimated from its JSON text (two per UTF-16 code unit); 0 when unset. */
export function storedBytes(key: string): number {
    return (readText(key)?.length ?? 0) * 2;
}

/** How Home sorts the characters (a sort id, validated by the caller). Kept in localStorage. */
export const HOME_SORT_KEY = 'grimoire-worlds.home-sort';

export function readHomeSort(): string | null {
    return localStore()?.getItem(HOME_SORT_KEY) ?? null;
}

export function writeHomeSort(sort: string): boolean {
    const store = localStore();
    if (!store) return false;
    try {
        store.setItem(HOME_SORT_KEY, sort);
        return true;
    } catch {
        return false;
    }
}
