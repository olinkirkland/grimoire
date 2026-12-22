/**
 * A small Promise wrapper around one IndexedDB database with one object store of keyed values. Only
 * `storage-util.ts` uses it. No dependency: the API needed here is a handful of requests.
 */

/** The database the app keeps its saved data in. */
export const DB_NAME = 'grimoire';
const DB_VERSION = 1;
/** The one object store: values by string key. */
const STORE = 'keyval';

/** What `storage-util.ts` needs from a store of keyed values. Tests swap in an in-memory one. */
export interface KeyValueBackend {
    /** Every key and its value. */
    entries(): Promise<Map<string, unknown>>;
    get(key: string): Promise<unknown>;
    set(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
    /** Deletes the whole database. */
    destroy(): Promise<void>;
}

function request<T>(req: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
    });
}

function factory(): IDBFactory {
    if (typeof indexedDB === 'undefined') throw new Error('IndexedDB is not available');
    return indexedDB;
}

/** The IndexedDB backend. Opens the database on first use and keeps the connection. */
export function idbBackend(): KeyValueBackend {
    let connection: Promise<IDBDatabase> | null = null;

    function open(): Promise<IDBDatabase> {
        connection ??= new Promise<IDBDatabase>((resolve, reject) => {
            const req = factory().open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = () => {
                if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
            };
            req.onsuccess = () => {
                const db = req.result;
                // Another tab deleting or upgrading the database shouldn't wait on this one.
                db.onversionchange = () => {
                    db.close();
                    connection = null;
                };
                resolve(db);
            };
            req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
        }).catch((error: unknown) => {
            connection = null;
            throw error;
        });
        return connection;
    }

    async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
        const db = await open();
        const tx = db.transaction(STORE, mode);
        const done = new Promise<void>((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
            tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
        });
        // A write counts once its transaction commits, not just once its request succeeds. Both are awaited
        // together, so a failed request never leaves the other promise rejected with no one listening.
        const [result] = await Promise.all([request(work(tx.objectStore(STORE))), done]);
        return result;
    }

    return {
        async entries() {
            const db = await open();
            const store = db.transaction(STORE, 'readonly').objectStore(STORE);
            const [keys, values] = await Promise.all([request(store.getAllKeys()), request(store.getAll())]);
            const map = new Map<string, unknown>();
            keys.forEach((key, index) => {
                if (typeof key === 'string') map.set(key, values[index]);
            });
            return map;
        },
        get: (key) => run('readonly', (store) => store.get(key)),
        set: async (key, value) => {
            await run('readwrite', (store) => store.put(value, key));
        },
        delete: async (key) => {
            await run('readwrite', (store) => store.delete(key));
        },
        async destroy() {
            if (connection) {
                const db = await connection.catch(() => null);
                db?.close();
                connection = null;
            }
            await new Promise<void>((resolve, reject) => {
                const req = factory().deleteDatabase(DB_NAME);
                req.onsuccess = () => resolve();
                req.onerror = () => reject(req.error ?? new Error('IndexedDB delete failed'));
            });
        }
    };
}

/** An in-memory backend with the same behavior, for tests. Values are kept as given. */
export function memoryBackend(): KeyValueBackend & { data: Map<string, unknown> } {
    const data = new Map<string, unknown>();
    return {
        data,
        entries: async () => new Map(data),
        get: async (key) => data.get(key),
        set: async (key, value) => {
            data.set(key, value);
        },
        delete: async (key) => {
            data.delete(key);
        },
        destroy: async () => {
            data.clear();
        }
    };
}
