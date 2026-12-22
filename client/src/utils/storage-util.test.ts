import { afterEach, describe, expect, it, vi } from 'vitest';
import { memoryBackend, type KeyValueBackend } from './idb';
import {
    CHARACTERS_KEY,
    CURRENT_CHARACTER_KEY,
    HOME_SORT_KEY,
    deleteStorage,
    flushStorage,
    isStorageLoaded,
    loadStorage,
    readCharacters,
    readCurrentCharacterId,
    readHomeSort,
    readWorlds,
    setStorageBackend,
    storedBytes,
    WORLDS_KEY,
    writeCharacters,
    writeCurrentCharacterId,
    writeHomeSort,
    writeWorlds
} from './storage-util';

/** A backend whose writes wait until `release()` is called, so a test can line writes up while one is in flight. */
function slowBackend() {
    const inner = memoryBackend();
    const writes: unknown[] = [];
    let release = () => {};
    let gate = new Promise<void>((resolve) => (release = resolve));
    const backend: KeyValueBackend = {
        ...inner,
        async set(key, value) {
            await gate;
            writes.push(value);
            await inner.set(key, value);
        }
    };
    return {
        backend,
        inner,
        writes,
        release: () => {
            release();
            gate = Promise.resolve();
        }
    };
}

describe('storage util', () => {
    afterEach(() => vi.restoreAllMocks());

    it('loads saved data from the database before anything reads it', async () => {
        const backend = memoryBackend();
        backend.data.set(CHARACTERS_KEY, JSON.stringify([{ id: 'a' }]));
        backend.data.set(CURRENT_CHARACTER_KEY, 'a');
        backend.data.set(WORLDS_KEY, '{not json');
        setStorageBackend(backend);
        expect(isStorageLoaded()).toBe(false);
        await loadStorage();
        expect(isStorageLoaded()).toBe(true);
        expect(readCharacters()).toEqual({ status: 'ok', value: [{ id: 'a' }] });
        expect(readCurrentCharacterId()).toBe('a');
        expect(readWorlds()).toEqual({ status: 'unreadable' });
    });

    it('reads a value that is not text as unreadable', async () => {
        const backend = memoryBackend();
        backend.data.set(CHARACTERS_KEY, { not: 'text' });
        setStorageBackend(backend);
        await loadStorage();
        expect(readCharacters()).toEqual({ status: 'unreadable' });
    });

    it('removes the old localStorage keys without copying them', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([{ id: 'old' }]));
        localStorage.setItem(WORLDS_KEY, '[]');
        localStorage.setItem(HOME_SORT_KEY, 'name');
        setStorageBackend(memoryBackend());
        await loadStorage();
        expect(localStorage.getItem(CHARACTERS_KEY)).toBeNull();
        expect(localStorage.getItem(WORLDS_KEY)).toBeNull();
        expect(readCharacters()).toEqual({ status: 'empty' });
        // UI prefs stay in localStorage.
        expect(readHomeSort()).toBe('name');
        expect(writeHomeSort('level')).toBe(true);
        expect(localStorage.getItem(HOME_SORT_KEY)).toBe('level');
    });

    it('writes through to the database, and reads the new value at once', async () => {
        const backend = memoryBackend();
        setStorageBackend(backend, true);
        const written = writeWorlds([{ id: 'w' }]);
        expect(readWorlds()).toEqual({ status: 'ok', value: [{ id: 'w' }] });
        expect(await written).toBe(true);
        expect(backend.data.get(WORLDS_KEY)).toBe('[{"id":"w"}]');
        expect(storedBytes(WORLDS_KEY)).toBe('[{"id":"w"}]'.length * 2);
        await writeCurrentCharacterId(null);
        expect(backend.data.has(CURRENT_CHARACTER_KEY)).toBe(false);
    });

    it('keeps writes in order, collapsing those made while one is in flight into the latest', async () => {
        const slow = slowBackend();
        setStorageBackend(slow.backend, true);
        const results = [1, 2, 3, 4].map((n) => writeCharacters([n]));
        slow.release();
        expect(await Promise.all(results)).toEqual([true, true, true, true]);
        // The first write took the latest value; the ones queued behind it had nothing left to write.
        expect(slow.writes).toEqual(['[4]']);
        expect(slow.inner.data.get(CHARACTERS_KEY)).toBe('[4]');

        // A write made after the last one finished is written again.
        await writeCharacters([5]);
        expect(slow.inner.data.get(CHARACTERS_KEY)).toBe('[5]');
    });

    it('never lets an older value land after a newer one', async () => {
        const slow = slowBackend();
        setStorageBackend(slow.backend, true);
        const first = writeCharacters(['old']);
        await Promise.resolve();
        const second = writeCharacters(['new']);
        slow.release();
        await Promise.all([first, second]);
        expect(slow.inner.data.get(CHARACTERS_KEY)).toBe('["new"]');
    });

    it('reports a failed write, and a later write tries again', async () => {
        const backend = memoryBackend();
        const set = vi.spyOn(backend, 'set').mockRejectedValueOnce(new DOMException('full', 'QuotaExceededError'));
        vi.spyOn(console, 'error').mockImplementation(() => {});
        setStorageBackend(backend, true);
        expect(await writeCharacters([1])).toBe(false);
        expect(await writeCharacters([1])).toBe(true);
        expect(set).toHaveBeenCalledTimes(2);
        expect(backend.data.get(CHARACTERS_KEY)).toBe('[1]');
    });

    it('when the database cannot be read, reads say unreadable and nothing is written over it', async () => {
        const backend = memoryBackend();
        backend.data.set(CHARACTERS_KEY, '[{"id":"kept"}]');
        vi.spyOn(backend, 'entries').mockRejectedValue(new Error('broken'));
        vi.spyOn(console, 'error').mockImplementation(() => {});
        setStorageBackend(backend);
        await loadStorage();
        expect(isStorageLoaded()).toBe(true);
        expect(readCharacters()).toEqual({ status: 'unreadable' });
        expect(await writeCharacters([])).toBe(false);
        expect(backend.data.get(CHARACTERS_KEY)).toBe('[{"id":"kept"}]');
    });

    it('deletes the whole database and writes nothing afterwards', async () => {
        const backend = memoryBackend();
        const destroy = vi.spyOn(backend, 'destroy');
        setStorageBackend(backend, true);
        await writeCharacters([1]);
        await deleteStorage();
        expect(destroy).toHaveBeenCalledOnce();
        expect(backend.data.size).toBe(0);
        expect(readCharacters()).toEqual({ status: 'empty' });
        expect(await writeCharacters([2])).toBe(false);
        await flushStorage();
        expect(backend.data.size).toBe(0);
    });
});
