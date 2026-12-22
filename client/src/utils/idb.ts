/**
 * A small Promise wrapper around one IndexedDB database with one object store of keyed values. Only
 * `storage-core.ts` uses it. No dependency: the API needed here is a handful of requests.
 */

/** The database the app keeps its saved data in. */
export const DB_NAME = 'grimoire';
const DB_VERSION = 1;
/** The one object store: values by string key. */
const STORE = 'keyval';

/** One change of a write: `value` is put at `key`, or the key is deleted when it is `null`. */
export interface Change {
    key: string;
    value: unknown;
    /** Put only if the key still exists, so a late save never brings back what another tab deleted. */
    ifPresent?: boolean;
}

/** What `storage-core.ts` needs from a store of keyed values. Tests swap in an in-memory one. */
export interface KeyValueBackend {
    /** Every key and its value. */
    entries(): Promise<Map<string, unknown>>;
    /** The values of these keys; a key with none is left out. */
    read(keys: string[]): Promise<Map<string, unknown>>;
    /** Makes all the changes or none. Resolves with the `ifPresent` keys left alone because they are gone. */
    write(changes: Change[]): Promise<string[]>;
    /** Deletes the whole database. */
    destroy(): Promise<void>;
    /** Calls back when another tab deletes the database. Nothing can be read or written from then on. */
    onDestroyed(callback: () => void): void;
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

/** Settles when the transaction does: a write counts once it is committed, not just once its requests succeed. */
function committed(tx: IDBTransaction): Promise<void> {
    return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
        tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
    });
}

/** The IndexedDB backend. Opens the database on first use and keeps the connection. */
export function idbBackend(): KeyValueBackend {
    let connection: Promise<IDBDatabase> | null = null;
    let destroyed = false;
    let onDestroyed = () => {};

    function open(): Promise<IDBDatabase> {
        if (destroyed) return Promise.reject(new Error('The database was deleted'));
        connection ??= new Promise<IDBDatabase>((resolve, reject) => {
            const req = factory().open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = () => {
                if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
            };
            req.onsuccess = () => {
                const db = req.result;
                // Another tab deleting or upgrading the database shouldn't wait on this one.
                db.onversionchange = (event) => {
                    db.close();
                    connection = null;
                    // No new version means it is being deleted: opening it again would make a new, empty one.
                    if (event.newVersion !== null) return;
                    destroyed = true;
                    onDestroyed();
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
        async read(keys) {
            const db = await open();
            const store = db.transaction(STORE, 'readonly').objectStore(STORE);
            const values = await Promise.all(keys.map((key) => request<unknown>(store.get(key))));
            const map = new Map<string, unknown>();
            keys.forEach((key, index) => {
                if (values[index] !== undefined) map.set(key, values[index]);
            });
            return map;
        },
        async write(changes) {
            const db = await open();
            const tx = db.transaction(STORE, 'readwrite');
            const store = tx.objectStore(STORE);
            const done = committed(tx);
            const gone: string[] = [];
            let checks = 0;
            // Committing at once, instead of when the browser finds the transaction idle, lets it finish even if the
            // page closes right after.
            const commitWhenChecked = () => {
                if (checks === 0) tx.commit?.();
            };
            const make = ({ key, value }: Change) => (value === null ? store.delete(key) : store.put(value, key));
            for (const change of changes) {
                if (!change.ifPresent || change.value === null) {
                    make(change);
                    continue;
                }
                checks++;
                const check = store.getKey(change.key);
                check.onsuccess = () => {
                    if (check.result === undefined) gone.push(change.key);
                    else make(change);
                    checks--;
                    commitWhenChecked();
                };
            }
            commitWhenChecked();
            await done;
            return gone;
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
        },
        onDestroyed(callback) {
            onDestroyed = callback;
        }
    };
}

/** What in-memory backends share when tests open one database in several tabs. */
export interface MemoryDatabase {
    data: Map<string, unknown>;
    tabs: Set<() => void>;
}

/**
 * An in-memory backend with the same behavior, for tests. Values are kept as given. Backends given the same
 * `database` act like tabs with the same database open.
 */
export function memoryBackend(
    database: MemoryDatabase = { data: new Map(), tabs: new Set() }
): KeyValueBackend & MemoryDatabase {
    const { data, tabs } = database;
    let destroyed = false;
    let onDestroyed = () => {};
    const close = () => {
        destroyed = true;
        onDestroyed();
    };
    tabs.add(close);
    const check = () => {
        if (destroyed) throw new Error('The database was deleted');
    };
    return {
        data,
        tabs,
        entries: async () => {
            check();
            return new Map(data);
        },
        read: async (keys) => {
            check();
            return new Map(keys.filter((key) => data.has(key)).map((key) => [key, data.get(key)]));
        },
        write: async (changes) => {
            check();
            const gone: string[] = [];
            for (const { key, value, ifPresent } of changes) {
                if (value === null) data.delete(key);
                else if (ifPresent && !data.has(key)) gone.push(key);
                else data.set(key, value);
            }
            return gone;
        },
        destroy: async () => {
            data.clear();
            for (const tab of tabs) if (tab !== close) tab();
        },
        onDestroyed: (callback) => {
            onDestroyed = callback;
        }
    };
}
