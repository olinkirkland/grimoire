import { memoryBackend } from '@/utils/storage/idb';
import { keysOf, readText, seedStored } from '@/utils/storage/storage-core';
import {
    CHARACTERS_KEY,
    itemKey,
    LAST_PAGES_KEY,
    readItems,
    setStorageBackend,
    WORLDS_KEY,
    type ListKey
} from '@/utils/storage/storage-util';

const isListKey = (key: string): key is ListKey =>
    key === CHARACTERS_KEY || key === WORLDS_KEY || key === LAST_PAGES_KEY;

function clearList(list: ListKey) {
    for (const key of keysOf(itemKey(list, ''))) seedStored(key, null);
}

/** Seeds each entry of a list under its own key. One without an id of its own gets a key that doesn't match it. */
function seedList(list: ListKey, raw: string) {
    clearList(list);
    const seed = (id: string, value: unknown, order: number) =>
        seedStored(itemKey(list, id), JSON.stringify({ order, value }));
    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        parsed = null;
    }
    if (list === LAST_PAGES_KEY && typeof parsed === 'object' && parsed !== null)
        Object.entries(parsed).forEach(([id, value], order) => seed(id, value, order));
    else if (Array.isArray(parsed)) {
        const taken = new Set<unknown>();
        parsed.forEach((value: unknown, order) => {
            const id = (value as { id?: unknown } | null)?.id;
            seed(typeof id === 'string' && !taken.has(id) ? id : `#${order}`, value, order);
            taken.add(id);
        });
    } else seedStored(itemKey(list, '#unreadable'), raw);
}

/** A saved list as one JSON text: an array, or an object by id for the last pages. Null when it has no items. */
function listText(list: ListKey): string | null {
    const items = readItems(list) ?? [];
    if (!items.length) return null;
    if (list === LAST_PAGES_KEY) return JSON.stringify(Object.fromEntries(items.map(({ id, value }) => [id, value])));
    return JSON.stringify(items.map(({ value }) => value));
}

/**
 * Saved data for tests, read and seeded as text like localStorage was: a list of items as one JSON text, though each
 * is stored on its own. Stores read what is seeded here as if the app had loaded it from IndexedDB; `vitest.setup.ts`
 * starts every test with an empty, in-memory database.
 */
export const testStorage = {
    getItem: (key: string): string | null => (isListKey(key) ? listText(key) : (readText(key) ?? null)),
    setItem: (key: string, raw: string) => (isListKey(key) ? seedList(key, raw) : seedStored(key, raw)),
    removeItem: (key: string) => (isListKey(key) ? clearList(key) : seedStored(key, null)),
    clear: () => setStorageBackend(memoryBackend(), true)
};
