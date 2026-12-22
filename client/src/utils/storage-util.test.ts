import { afterEach, describe, expect, it, vi } from 'vitest';
import { memoryBackend } from './idb';
import {
    CHARACTERS_KEY,
    CURRENT_CHARACTER_KEY,
    deleteItem,
    deleteStorage,
    flushStorage,
    HOME_SORT_KEY,
    isStorageLoaded,
    itemKey,
    loadStorage,
    readCurrentCharacterId,
    readHomeSort,
    readItem,
    readItems,
    setStorageBackend,
    storedBytes,
    WORLDS_KEY,
    writeCurrentCharacterId,
    writeHomeSort,
    writeItem
} from './storage-util';

const A = itemKey(CHARACTERS_KEY, 'a');
const stored = (order: number, value: unknown) => JSON.stringify({ order, value });

/** An in-memory backend whose writes wait until `release()` is called. */
function slowBackend() {
    const backend = memoryBackend();
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const write = backend.write;
    const spy = vi.spyOn(backend, 'write').mockImplementation(async (changes) => {
        await gate;
        return write(changes);
    });
    return { backend, write: spy, release: () => release() };
}

describe('storage util', () => {
    afterEach(() => vi.restoreAllMocks());

    it('loads saved data from the database before anything reads it', async () => {
        const backend = memoryBackend();
        backend.data.set(itemKey(CHARACTERS_KEY, 'b'), stored(2, 'second'));
        backend.data.set(A, stored(1, 'first'));
        backend.data.set(CURRENT_CHARACTER_KEY, 'a');
        setStorageBackend(backend);
        expect(isStorageLoaded()).toBe(false);
        await loadStorage();
        expect(isStorageLoaded()).toBe(true);
        expect(readItems(CHARACTERS_KEY)).toEqual([
            { id: 'a', value: 'first' },
            { id: 'b', value: 'second' }
        ]);
        expect(readCurrentCharacterId()).toBe('a');
        expect(readItems(WORLDS_KEY)).toEqual([]);
    });

    it('reads an item that is not text, or not JSON, as one without a value', async () => {
        const backend = memoryBackend();
        backend.data.set(A, { not: 'text' });
        backend.data.set(itemKey(CHARACTERS_KEY, 'b'), '{not json');
        setStorageBackend(backend);
        await loadStorage();
        expect(readItems(CHARACTERS_KEY)).toEqual([
            { id: 'a', value: undefined },
            { id: 'b', value: undefined }
        ]);
    });

    it('removes the old localStorage keys without copying them', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([{ id: 'old' }]));
        localStorage.setItem(WORLDS_KEY, '[]');
        localStorage.setItem(HOME_SORT_KEY, 'name');
        setStorageBackend(memoryBackend());
        await loadStorage();
        expect(localStorage.getItem(CHARACTERS_KEY)).toBeNull();
        expect(localStorage.getItem(WORLDS_KEY)).toBeNull();
        expect(readItems(CHARACTERS_KEY)).toEqual([]);
        // UI prefs stay in localStorage.
        expect(readHomeSort()).toBe('name');
        expect(writeHomeSort('level')).toBe(true);
        expect(localStorage.getItem(HOME_SORT_KEY)).toBe('level');
    });

    it('writes only the item that changed, keeps its place, and reads the new value at once', async () => {
        const backend = memoryBackend();
        const write = vi.spyOn(backend, 'write');
        setStorageBackend(backend, true);
        await Promise.all([writeItem(CHARACTERS_KEY, 'a', 1), writeItem(CHARACTERS_KEY, 'b', 2)]);
        // Saved together.
        expect(write).toHaveBeenCalledOnce();
        const written = writeItem(CHARACTERS_KEY, 'a', 3);
        expect(readItem(CHARACTERS_KEY, 'a')).toEqual({ id: 'a', value: 3 });
        expect(await written).toBe(true);
        expect(write.mock.calls[1][0].map((change) => change.key)).toEqual([A]);
        expect(readItems(CHARACTERS_KEY)?.map(({ value }) => value)).toEqual([3, 2]);
        const texts = [...backend.data.values()] as string[];
        expect(storedBytes(CHARACTERS_KEY)).toBe(texts.join('').length * 2);
        await Promise.all([deleteItem(CHARACTERS_KEY, 'a'), deleteItem(CHARACTERS_KEY, 'b')]);
        expect(backend.data.size).toBe(0);
        expect(storedBytes(CHARACTERS_KEY)).toBe(0);
    });

    it('remembers the current character, and that there is none', async () => {
        const backend = memoryBackend();
        setStorageBackend(backend, true);
        await writeCurrentCharacterId('a');
        expect(backend.data.get(CURRENT_CHARACTER_KEY)).toBe('a');
        await writeCurrentCharacterId(null);
        expect(backend.data.has(CURRENT_CHARACTER_KEY)).toBe(false);
        expect(readCurrentCharacterId()).toBeNull();
    });

    it('never lets an older value land after a newer one', async () => {
        const { backend, release } = slowBackend();
        setStorageBackend(backend, true);
        const first = writeItem(CHARACTERS_KEY, 'a', 'old');
        await Promise.resolve();
        const second = writeItem(CHARACTERS_KEY, 'a', 'new');
        release();
        expect(await Promise.all([first, second])).toEqual([true, true]);
        expect(backend.data.get(A)).toContain('"new"');
    });

    it('has an edit on its way to the database before the page can close', async () => {
        const { backend, write, release } = slowBackend();
        backend.data.set(A, stored(1, 'old'));
        setStorageBackend(backend);
        await loadStorage();
        void writeItem(CHARACTERS_KEY, 'a', 'last words');
        // A microtask later, still in the same turn of the event loop as the edit.
        await Promise.resolve();
        await Promise.resolve();
        expect(write).toHaveBeenCalledOnce();
        // Closing sends it again without the check that could keep it from finishing.
        window.dispatchEvent(new Event('pagehide'));
        expect(write).toHaveBeenCalledTimes(2);
        expect(write.mock.calls[1][0]).toEqual([{ key: A, value: stored(1, 'last words') }]);
        release();
        await flushStorage();
        window.dispatchEvent(new Event('pagehide'));
        expect(write).toHaveBeenCalledTimes(2);
    });

    it('reports a failed write, and tries it again with the next one', async () => {
        const backend = memoryBackend();
        const write = vi.spyOn(backend, 'write').mockRejectedValueOnce(new DOMException('full', 'QuotaExceededError'));
        vi.spyOn(console, 'error').mockImplementation(() => {});
        setStorageBackend(backend, true);
        expect(await writeItem(CHARACTERS_KEY, 'a', 1)).toBe(false);
        expect(await writeItem(CHARACTERS_KEY, 'b', 2)).toBe(true);
        expect(write).toHaveBeenCalledTimes(2);
        expect(backend.data.size).toBe(2);
    });

    it('when the database cannot be read, says so and writes nothing over it', async () => {
        const backend = memoryBackend();
        backend.data.set(A, 'kept');
        vi.spyOn(backend, 'entries').mockRejectedValue(new Error('broken'));
        vi.spyOn(console, 'error').mockImplementation(() => {});
        setStorageBackend(backend);
        await loadStorage();
        expect(isStorageLoaded()).toBe(true);
        expect(readItems(CHARACTERS_KEY)).toBeNull();
        expect(await writeItem(CHARACTERS_KEY, 'a', 1)).toBe(false);
        expect(await deleteItem(CHARACTERS_KEY, 'a')).toBe(false);
        expect(backend.data.get(A)).toBe('kept');
    });

    it('deletes the whole database and writes nothing afterwards', async () => {
        const backend = memoryBackend();
        const destroy = vi.spyOn(backend, 'destroy');
        setStorageBackend(backend, true);
        await writeItem(CHARACTERS_KEY, 'a', 1);
        await deleteStorage();
        expect(destroy).toHaveBeenCalledOnce();
        expect(readItems(CHARACTERS_KEY)).toEqual([]);
        expect(await writeItem(CHARACTERS_KEY, 'a', 2)).toBe(false);
        await flushStorage();
        expect(backend.data.size).toBe(0);
    });
});
