/**
 * Keeps this tab's copy of the database and writes changes through to it. Only `storage-util.ts` uses it.
 *
 * Reads come from memory, filled once by `loadStorage()`. A write updates memory at once; the writes made in one go
 * are saved together, in one transaction that starts before the browser does anything else, and IndexedDB runs
 * transactions in the order they were started. A write touches only the keys that changed, so it leaves what other
 * tabs saved alone, and it never brings back a key another tab deleted.
 *
 * After a write the other tabs are told which keys changed. They read those again and call their listeners, which
 * update the stores without saving. Without a channel between tabs, a tab catches up when it is shown again.
 */
import { idbBackend, type KeyValueBackend } from './idb';
import { openTabChannel, type TabChannel } from './tab-channel';

/** `failed`: the database couldn't be read, so nothing may be written over it. `closed`: it is being deleted. */
type State = 'idle' | 'ready' | 'failed' | 'closed';

/** Writes saved together. `done` resolves with the keys that were not stored. */
interface Batch {
    keys: Set<string>;
    done: Promise<ReadonlySet<string>>;
}

let backend: KeyValueBackend = idbBackend();
let openChannel: () => TabChannel | null = openTabChannel;
let channel: TabChannel | null = null;
let state: State = 'idle';
let loading: Promise<void> | null = null;
/** Every saved value as last read or written: the text, or `null` for a value that isn't text (unreadable). */
const memory = new Map<string, string | null>();
/** The keys the database holds, as far as this tab knows. */
const stored = new Set<string>();
/** Keys whose last write failed. They are tried again with the next write of their group. */
const failed = new Set<string>();
/** The batch still being filled, and those being saved, oldest first. */
let filling: Batch | null = null;
const saving = new Set<Batch>();
/** Counts writes, and says which one last wrote each key: a read that started earlier must not undo it. */
let writeCount = 0;
const writtenAt = new Map<string, number>();
/** The last read of other tabs' changes; the next one waits for it. */
let refreshing: Promise<void> = Promise.resolve();

let onChanged: (keys: string[]) => void = () => {};
let onDeleted: () => void = () => {};

/** Sets who hears which keys other tabs changed or deleted, once memory has them. */
export function onKeysChanged(callback: (keys: string[]) => void) {
    onChanged = callback;
}

/** Sets who hears that another tab deleted the database. */
export function onStorageDeleted(callback: () => void) {
    onDeleted = callback;
}

function clearMemory() {
    memory.clear();
    stored.clear();
    failed.clear();
    writtenAt.clear();
}

function remember(key: string, value: unknown) {
    memory.set(key, typeof value === 'string' ? value : null);
    stored.add(key);
}

function forget(key: string) {
    memory.delete(key);
    stored.delete(key);
}

/**
 * Reads the saved data into memory. Call once before making any store; later calls return the same promise.
 * Never rejects: when the database can't be read, reads say so and every write fails (so nothing is written over
 * data that may still be there), and the stores tell the player saving failed.
 */
export function loadStorage(): Promise<void> {
    loading ??= (async () => {
        backend.onDestroyed(() => {
            state = 'closed';
            onDeleted();
        });
        // Listening starts before the read, so nothing saved meanwhile is missed.
        channel = openChannel();
        channel?.listen(refresh);
        try {
            const entries = await backend.entries();
            clearMemory();
            for (const [key, value] of entries) remember(key, value);
            if (state === 'idle') state = 'ready';
        } catch (error) {
            console.error('Saved data could not be read', error);
            if (state === 'idle') state = 'failed';
        }
    })();
    return loading;
}

/** True once `loadStorage()` has finished (whether or not the database could be read). */
export function isStorageLoaded(): boolean {
    return state !== 'idle';
}

export function isReadable(): boolean {
    return state !== 'failed';
}

/** Deletes the whole database. Nothing more is written afterwards: reload the page to start again. */
export async function deleteStorage(): Promise<void> {
    state = 'closed';
    await flushStorage();
    await backend.destroy();
    clearMemory();
}

/**
 * Uses another backend and channel between tabs (tests use in-memory ones; no channel by default). Clears what was
 * loaded; `ready` skips `loadStorage()`.
 */
export function setStorageBackend(
    next: KeyValueBackend,
    ready = false,
    nextChannel: () => TabChannel | null = () => null
) {
    backend = next;
    openChannel = nextChannel;
    channel = null;
    clearMemory();
    filling = null;
    saving.clear();
    refreshing = Promise.resolve();
    loading = ready ? Promise.resolve() : null;
    state = ready ? 'ready' : 'idle';
}

/** Waits for every write so far to finish (for tests and before deleting). */
export async function flushStorage(): Promise<void> {
    await Promise.all([...saving, ...(filling ? [filling] : [])].map((batch) => batch.done));
}

/** The text kept for a key: `undefined` when unset, `null` when it isn't text. */
export function readText(key: string): string | null | undefined {
    return memory.get(key);
}

/** Every key that starts with `prefix`. */
export function keysOf(prefix: string): string[] {
    return [...memory.keys()].filter((key) => key.startsWith(prefix));
}

/** Seeds or clears a key in memory only, for stores to read. For tests only. */
export function seedStored(key: string, raw: string | null) {
    if (raw === null) forget(key);
    else memory.set(key, raw);
}

/**
 * Sets (or with `null`, removes) a key in memory now and saves it. Resolves false when it wasn't stored: storage is
 * unavailable, unreadable or full, or another tab deleted the key. `group` is the start of the keys whose failed
 * writes are tried again with this one.
 */
export function writeText(key: string, raw: string | null, group = key): Promise<boolean> {
    if (state !== 'ready') return Promise.resolve(false);
    if (!failed.has(key) && memory.get(key) === (raw ?? undefined)) {
        // Nothing to write, but the same value may still be on its way.
        const last = [...saving, ...(filling ? [filling] : [])].reverse().find((batch) => batch.keys.has(key));
        return last ? last.done.then((lost) => !lost.has(key)) : Promise.resolve(true);
    }
    if (raw === null) memory.delete(key);
    else memory.set(key, raw);
    writtenAt.set(key, ++writeCount);
    filling ??= startBatch();
    filling.keys.add(key);
    for (const other of failed) if (other.startsWith(group)) filling.keys.add(other);
    return filling.done.then((lost) => !lost.has(key));
}

/** A batch that saves itself once the code running now is done (a microtask, so before the page can close). */
function startBatch(): Batch {
    const keys = new Set<string>();
    const batch: Batch = { keys, done: Promise.resolve().then(() => save(batch)) };
    return batch;
}

const change = (key: string) => ({ key, value: memory.get(key) ?? null });

async function save(batch: Batch): Promise<ReadonlySet<string>> {
    const { keys } = batch;
    if (filling === batch) filling = null;
    if (state !== 'ready') return keys;
    saving.add(batch);
    try {
        const changes = [...keys].map((key) => ({ ...change(key), ifPresent: stored.has(key) }));
        const gone = await backend.write(changes);
        for (const { key, value } of changes) {
            failed.delete(key);
            if (value === null) stored.delete(key);
            else stored.add(key);
        }
        gone.forEach(forget);
        const lost = new Set(gone);
        const saved = [...keys].filter((key) => !lost.has(key));
        if (saved.length) channel?.post(saved);
        // Another tab deleted these: this tab lets go of them too.
        if (gone.length) onChanged(gone);
        return lost;
    } catch (error) {
        console.error('Saved data could not be written', error);
        keys.forEach((key) => failed.add(key));
        return keys;
    } finally {
        saving.delete(batch);
    }
}

/** Reads keys other tabs changed (all of them when none are named) into memory, then tells the listener. */
function refresh(keys?: string[]) {
    refreshing = refreshing
        .then(() => loading)
        .then(() => readChanges(keys))
        .catch((error: unknown) => console.error('Changes made in another tab could not be read', error));
}

async function readChanges(keys?: string[]) {
    // This tab's own writes land first, so what is read is what the database ends up with.
    while (filling || saving.size) await flushStorage();
    if (state !== 'ready') return;
    const start = writeCount;
    const found = keys ? await backend.read(keys) : await backend.entries();
    if (state !== 'ready') return;
    const changed: string[] = [];
    for (const key of keys ?? new Set([...memory.keys(), ...found.keys()])) {
        // Written here since the read began, or still waiting to be written: this tab's value is the newer one.
        if ((writtenAt.get(key) ?? 0) > start || failed.has(key)) continue;
        const value = found.get(key);
        const text = value === undefined ? undefined : typeof value === 'string' ? value : null;
        if (memory.has(key) === found.has(key) && memory.get(key) === text) continue;
        if (found.has(key)) remember(key, value);
        else forget(key);
        changed.push(key);
    }
    if (changed.length) onChanged(changed);
}

/**
 * The page is closing: saves that are still checking whether their keys exist may not get to finish, so they are
 * sent again without the check. The browser completes those on its own.
 */
function saveBeforeClosing() {
    const keys = new Set([...saving].flatMap((batch) => [...batch.keys]));
    if (state === 'ready' && keys.size) backend.write([...keys].map(change)).catch(() => {});
}

if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', saveBeforeClosing);
    // Catches up on anything missed: the browser has no channel between tabs, or it had put this one to sleep.
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && state === 'ready') refresh();
    });
}
