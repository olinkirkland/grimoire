/**
 * The only place the app saves and reads its data. Saved data (characters, worlds, last pages, test characters) lives
 * in IndexedDB, each item under its own key, so saving one never touches the others (`storage-core.ts` has the
 * reading, writing and following of other tabs). Small UI prefs (Home sort) stay in localStorage. Reads return
 * `unknown`: callers validate what they get.
 *
 * IndexedDB is asynchronous, so the app calls `loadStorage()` once before any store is made (App.vue shows a load
 * state meanwhile). Reads then come from memory.
 */
import type { KeyValueBackend } from './idb';
import * as core from './storage-core';
import type { TabChannel } from './tab-channel';

export { deleteStorage, flushStorage, isStorageLoaded, onStorageDeleted } from './storage-core';

/** The saved characters of the world-driven app. */
export const CHARACTERS_KEY = 'grimoire-worlds.characters';

/** The id of the character being made or last opened, so a reload resumes it. Kept as plain text, not JSON. */
export const CURRENT_CHARACTER_KEY = 'grimoire-worlds.current-character';

/** The creation page each saved character was last on, by character id. Kept apart from the characters. */
export const LAST_PAGES_KEY = 'grimoire-worlds.last-pages';

/** The worlds the player made or imported: world documents, valid or not. The default world is never stored. */
export const WORLDS_KEY = 'grimoire-worlds.worlds';

/** The World Designer's test character of each world, by world id: its answers only. Not one of the characters. */
export const TEST_CHARACTERS_KEY = 'grimoire-worlds.test-characters';

/** A kind of saved item. Each item is kept under `<list key>/<id>`. */
export type ListKey = typeof CHARACTERS_KEY | typeof LAST_PAGES_KEY | typeof WORLDS_KEY | typeof TEST_CHARACTERS_KEY;

/** In the order listeners hear about them: a character is read with its world, and a page belongs to a character. */
const LISTS: readonly ListKey[] = [WORLDS_KEY, CHARACTERS_KEY, LAST_PAGES_KEY, TEST_CHARACTERS_KEY];

/** Keys once kept in localStorage; removed on load (data is not copied). */
const OLD_LOCAL_KEYS = [...LISTS, CURRENT_CHARACTER_KEY, 'grimoire-worlds.draft-character'];

/** One saved item. `value` is undefined when what is stored can't be read. */
export interface StoredItem {
    id: string;
    value: unknown;
}

/** How an item is stored: `order` places it in its list, which lists items in the order they were added. */
interface Envelope {
    order: number;
    value: unknown;
}

type ChangeListener = (list: ListKey, ids: string[]) => void;
let listeners: ChangeListener[] = [];

/**
 * Hears which items another tab changed or deleted; reading them gives the new state. Listeners are called in the
 * order they were added, and must not save anything back.
 */
export function onStoredChange(listener: ChangeListener) {
    listeners.push(listener);
}

core.onKeysChanged((keys) => {
    for (const list of LISTS) {
        const prefix = itemKey(list, '');
        const ids = keys.filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
        if (ids.length) listeners.forEach((listener) => listener(list, ids));
    }
});

/** A browser storage area, or null when it is blocked (privacy settings, sandboxed frames), which can throw. */
function area(name: 'localStorage' | 'sessionStorage'): Storage | null {
    try {
        return typeof window === 'undefined' ? null : window[name];
    } catch {
        return null;
    }
}

/** Writes to a storage area. Returns false when it is unavailable or full. */
function writeArea(name: 'localStorage' | 'sessionStorage', key: string, value: string): boolean {
    try {
        const store = area(name);
        store?.setItem(key, value);
        return store !== null;
    } catch {
        return false;
    }
}

/** Reads the saved data into memory. Call once before making any store; later calls return the same promise. */
export function loadStorage(): Promise<void> {
    if (!core.isStorageLoaded()) for (const key of OLD_LOCAL_KEYS) area('localStorage')?.removeItem(key);
    return core.loadStorage();
}

/** Uses another backend, and channel between tabs, with no listeners (for tests). `ready` skips `loadStorage()`. */
export function setStorageBackend(next: KeyValueBackend, ready = false, channel?: () => TabChannel | null) {
    listeners = [];
    core.setStorageBackend(next, ready, channel);
}

export function itemKey(list: ListKey, id: string): string {
    return `${list}/${id}`;
}

function envelope(list: ListKey, id: string): Envelope | null {
    try {
        const parsed = JSON.parse(core.readText(itemKey(list, id)) ?? 'null') as Partial<Envelope> | null;
        if (typeof parsed !== 'object' || parsed === null) return null;
        return { order: typeof parsed.order === 'number' ? parsed.order : 0, value: parsed.value };
    } catch {
        return null;
    }
}

/** The place of every item of a list, by id. */
export function storedOrder(list: ListKey): Map<string, number> {
    const ids = core.keysOf(itemKey(list, '')).map((key) => key.slice(itemKey(list, '').length));
    return new Map(ids.map((id) => [id, envelope(list, id)?.order ?? 0]));
}

/** A saved item, or null when there is none by that id. */
export function readItem(list: ListKey, id: string): StoredItem | null {
    if (core.readText(itemKey(list, id)) === undefined) return null;
    return { id, value: envelope(list, id)?.value };
}

/** Every saved item of a list, in order; null when the database couldn't be read. */
export function readItems(list: ListKey): StoredItem[] | null {
    if (!core.isReadable()) return null;
    const order = [...storedOrder(list)].sort(([, a], [, b]) => a - b);
    return order.map(([id]) => ({ id, value: envelope(list, id)?.value }));
}

/**
 * Saves one item; a new one goes last in its list. Resolves false when it wasn't stored: storage is unavailable or
 * full, or another tab deleted the item (then listeners have heard so).
 */
export function writeItem(list: ListKey, id: string, value: unknown): Promise<boolean> {
    const known = envelope(list, id)?.order;
    // The time keeps items added in different tabs in the order they were added.
    const order = known ?? Math.max(Date.now(), ...[...storedOrder(list).values()].map((place) => place + 1));
    return core.writeText(itemKey(list, id), JSON.stringify({ order, value }), itemKey(list, ''));
}

/** Deletes one item. Resolves false when that failed. */
export function deleteItem(list: ListKey, id: string): Promise<boolean> {
    return core.writeText(itemKey(list, id), null, itemKey(list, ''));
}

/** About how many bytes a list takes, estimated from its JSON text (two per UTF-16 code unit); 0 when empty. */
export function storedBytes(list: ListKey): number {
    return core.keysOf(itemKey(list, '')).reduce((sum, key) => sum + (core.readText(key)?.length ?? 0) * 2, 0);
}

/**
 * The character to resume. A tab remembers its own (in sessionStorage), so opening another character in one tab
 * doesn't change what a reload resumes in another; a new tab gets the one last opened anywhere.
 */
export function readCurrentCharacterId(): string | null {
    const own = area('sessionStorage')?.getItem(CURRENT_CHARACTER_KEY) ?? null;
    return (own ?? core.readText(CURRENT_CHARACTER_KEY)) || null;
}

export function writeCurrentCharacterId(id: string | null): Promise<boolean> {
    writeArea('sessionStorage', CURRENT_CHARACTER_KEY, id ?? '');
    return core.writeText(CURRENT_CHARACTER_KEY, id);
}

/** How Home sorts the characters (a sort id, validated by the caller). Kept in localStorage. */
export const HOME_SORT_KEY = 'grimoire-worlds.home-sort';

export function readHomeSort(): string | null {
    return area('localStorage')?.getItem(HOME_SORT_KEY) ?? null;
}

export function writeHomeSort(sort: string): boolean {
    return writeArea('localStorage', HOME_SORT_KEY, sort);
}
