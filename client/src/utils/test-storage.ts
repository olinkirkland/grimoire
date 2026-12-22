import { memoryBackend } from './idb';
import { rawStored, seedStored, setStorageBackend } from './storage-util';

/**
 * Saved data for tests, read and seeded as text like localStorage was. Stores read what is seeded here as if the
 * app had loaded it from IndexedDB; `vitest.setup.ts` starts every test with an empty, in-memory database.
 */
export const testStorage = {
    getItem: (key: string): string | null => rawStored(key),
    setItem: (key: string, raw: string) => seedStored(key, raw),
    removeItem: (key: string) => seedStored(key, null),
    clear: () => setStorageBackend(memoryBackend(), true)
};
