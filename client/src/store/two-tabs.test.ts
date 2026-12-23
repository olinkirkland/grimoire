import type { Character } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { memoryBackend, type MemoryDatabase } from '@/utils/storage/idb';
import type { TabChannel } from '@/utils/storage/tab-channel';
import testWorld from '@/worlds/test-world.json';
import { createPinia, type Pinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Each tab is its own copy of the storage modules and stores, over one database. Tabs share jsdom's sessionStorage,
// which real tabs don't, so `openTab` empties it.

let database: MemoryDatabase;
/** What each tab listens with; null for browsers without a channel between tabs. */
let listeners: Set<(keys: string[]) => void> | null;

function hubChannel(): TabChannel | null {
    if (!listeners) return null;
    const hub = listeners;
    let own: ((keys: string[]) => void) | null = null;
    return {
        post: (keys) => hub.forEach((listener) => listener !== own && setTimeout(() => listener(keys))),
        listen: (callback) => {
            own = callback;
            hub.add(callback);
        }
    };
}

/** Long enough for saves, messages and the reads they cause. */
async function settle() {
    for (let turn = 0; turn < 10; turn++) await new Promise((resolve) => setTimeout(resolve));
}

async function openTab() {
    vi.resetModules();
    sessionStorage.clear();
    const storage = await import('@/utils/storage/storage-util');
    const { useCharacterStore } = await import('./character-store');
    const { useWorldStore } = await import('./world-store');
    const { useDesignerStore } = await import('./designer-store');
    const backend = memoryBackend(database);
    const write = vi.spyOn(backend, 'write');
    storage.setStorageBackend(backend, false, hubChannel);
    await storage.loadStorage();
    const pinia: Pinia = createPinia();
    const characters = useCharacterStore(pinia);
    const worlds = useWorldStore(pinia);
    return { storage, backend, write, characters, worlds, designer: useDesignerStore(pinia) };
}

type Tab = Awaited<ReturnType<typeof openTab>>;

const sample = (id: string, name = id, worldId = testWorld.id) => {
    const base = sampleCharacter() as Character;
    return { ...base, id, worldId, fields: { ...base.fields, 'identity.name': name } } as Character;
};
const world = (id: string, name = id) => JSON.stringify({ ...testWorld, id, name });
const names = (tab: Tab) => tab.characters.characters.map((entry) => entry.fields['identity.name']);
const worldNames = (tab: Tab) => tab.worlds.entries.slice(1).map((entry) => entry.name);

/** Two tabs opened on two characters (`a`, `b`) and two worlds (`w1`, `w2`). */
async function openTwo(): Promise<[Tab, Tab]> {
    const seed = await openTab();
    seed.worlds.importText(world('w1'));
    seed.worlds.importText(world('w2'));
    seed.characters.add(sample('a', 'a', 'w1'));
    seed.characters.add(sample('b'));
    await settle();
    return [await openTab(), await openTab()];
}

function rename(tab: Tab, id: string, name: string) {
    expect(tab.characters.select(id)).toBe(true);
    tab.characters.setField('identity.name', name);
}

beforeEach(() => {
    database = { data: new Map(), tabs: new Set() };
    listeners = new Set();
});
afterEach(() => vi.restoreAllMocks());

describe.each([
    ['with a channel between tabs', true],
    ['without one', false]
])('two tabs, %s', (_, hasChannel) => {
    beforeEach(() => {
        if (!hasChannel) listeners = null;
    });

    it('keep the characters each other added, changed and deleted', async () => {
        const [one, two] = await openTwo();
        one.characters.add(sample('new'));
        rename(one, 'a', 'Changed');
        await settle();
        rename(two, 'b', 'Edited');
        await settle();
        expect(names(await openTab())).toEqual(['Changed', 'Edited', 'new']);
    });

    it('never bring back a deleted character by saving another, or the character itself', async () => {
        const [one, two] = await openTwo();
        one.characters.remove('a');
        await settle();
        rename(two, 'b', 'Edited');
        two.characters.add(sample('new'));
        // Without a channel, this tab still lists it.
        if (!hasChannel) rename(two, 'a', 'Back?');
        await settle();
        expect(names(two)).toEqual(['Edited', 'new']);
        expect(two.characters.isListed(two.characters.character.id)).toBe(hasChannel);
        expect(two.characters.notice).toBeNull();
        expect(names(await openTab())).toEqual(['Edited', 'new']);
    });

    it('keep the worlds each other added, changed and deleted', async () => {
        const [one, two] = await openTwo();
        one.worlds.importText(world('w3'));
        one.worlds.remove('w2');
        await settle();
        expect(await two.worlds.saveWorld('w1', { ...testWorld, name: 'Renamed' })).toBe(true);
        expect(await two.worlds.saveWorld('w2', { ...testWorld, name: 'Back?' })).toBe(false);
        await settle();
        expect(two.worlds.has('w2')).toBe(false);
        expect(worldNames(await openTab())).toEqual(['Renamed', 'w3']);
    });

    it('keep each last page', async () => {
        const [one, two] = await openTwo();
        one.characters.rememberPage('a', { kind: 'step', id: 'heritage' });
        await settle();
        two.characters.rememberPage('b', { kind: 'done', id: 'done' });
        await settle();
        const fresh = await openTab();
        expect(fresh.characters.lastPage('a')).toEqual({ kind: 'step', id: 'heritage' });
        expect(fresh.characters.lastPage('b')).toEqual({ kind: 'done', id: 'done' });
        one.characters.remove('a');
        await settle();
        expect([...database.data.keys()].filter((key) => key.endsWith('/a'))).toEqual([]);
    });

    it('let the last write win, for that item only', async () => {
        const [one, two] = await openTwo();
        rename(one, 'a', 'First');
        await settle();
        rename(two, 'a', 'Second');
        await settle();
        expect(names(await openTab())).toEqual(['Second', 'b']);
    });

    it('catch up when shown again', async () => {
        const [one, two] = await openTwo();
        rename(one, 'a', 'Changed');
        one.worlds.remove('w2');
        await settle();
        two.write.mockClear();
        document.dispatchEvent(new Event('visibilitychange'));
        await settle();
        expect(names(two)).toEqual(['Changed', 'b']);
        expect(worldNames(two)).toEqual(['w1']);
        expect(two.write).not.toHaveBeenCalled();
    });

    it('write nothing back after the database was reset in the other', async () => {
        const [one, two] = await openTwo();
        const deleted = vi.fn();
        two.storage.onStorageDeleted(deleted);
        await one.storage.deleteStorage();
        expect(deleted).toHaveBeenCalledOnce();
        rename(two, 'a', 'Back?');
        two.characters.add(sample('new'));
        two.worlds.create();
        await settle();
        expect(database.data.size).toBe(0);
    });
});

describe('a tab that hears of changes', () => {
    it('shows them, in the order they were added, without saving anything back', async () => {
        const [one, two] = await openTwo();
        two.write.mockClear();
        rename(one, 'a', 'Changed');
        one.characters.add(sample('new'));
        one.characters.remove('b');
        one.characters.rememberPage('a', { kind: 'step', id: 'heritage' });
        one.worlds.importText(world('w3'));
        await one.worlds.saveWorld('w1', { ...testWorld, name: 'Renamed' });
        await settle();
        const writes = one.write.mock.calls.length;
        await settle();
        expect(names(two)).toEqual(['Changed', 'new']);
        expect(worldNames(two)).toEqual(['Renamed', 'w2', 'w3']);
        expect(two.characters.lastPage('a')).toEqual({ kind: 'step', id: 'heritage' });
        expect(two.write).not.toHaveBeenCalled();
        expect(one.write).toHaveBeenCalledTimes(writes);
    });

    it('ends up with the same as the other after both change one character at once', async () => {
        const [one, two] = await openTwo();
        rename(one, 'a', 'One');
        rename(two, 'a', 'Two');
        await settle();
        expect(names(one)).toEqual(names(two));
        expect(names(await openTab())).toEqual(names(two));
    });

    it('keeps the unsaved new character, and the one being edited when another changes', async () => {
        const [one, two] = await openTwo();
        const blank = two.characters.character;
        rename(one, 'a', 'Changed');
        await settle();
        expect(two.characters.character).toBe(blank);
        two.characters.select('b');
        const inHand = two.characters.character;
        rename(one, 'a', 'Again');
        one.characters.add(sample('new'));
        await settle();
        expect(two.characters.character).toBe(inHand);
        expect(names(two)).toEqual(['Again', 'b', 'new']);
    });

    it('starts over when the character in hand, or its world, is deleted', async () => {
        const [one, two] = await openTwo();
        two.characters.select('b');
        one.characters.remove('b');
        await settle();
        expect(two.characters.character.fields).toEqual({});
        two.characters.select('a');
        one.characters.deleteWorld('w1');
        await settle();
        expect(two.characters.character.fields).toEqual({});
        expect(names(two)).toEqual(['a']);
    });

    it('keeps its own current character, which a reload resumes', async () => {
        const [one, two] = await openTwo();
        two.characters.select('b');
        await settle();
        const session = sessionStorage.getItem(two.storage.CURRENT_CHARACTER_KEY);
        one.characters.select('a');
        await settle();
        expect(two.characters.character.id).toBe('b');
        expect(session).toBe('b');
        // A new tab resumes the one last opened anywhere; a reload, its own.
        const fresh = await openTab();
        expect(fresh.characters.character.id).toBe('a');
        sessionStorage.setItem(fresh.storage.CURRENT_CHARACTER_KEY, 'b');
        expect(fresh.storage.readCurrentCharacterId()).toBe('b');
    });

    it('can still read the characters of a world deleted in the other', async () => {
        const [one, two] = await openTwo();
        // The copy stored with the character is older than the world.
        await one.worlds.saveWorld('w1', { ...testWorld, name: 'Newer' });
        await settle();
        one.write.mockClear();
        one.characters.deleteWorld('w1');
        await settle();
        // The copies its characters keep are stored in one go with the deletion.
        expect(one.write).toHaveBeenCalledOnce();
        expect(one.write.mock.calls[0][0].map((change) => change.key.split('/')[1])).toEqual(['a', 'w1']);
        const loaded = two.characters.characters.find((entry) => entry.id === 'a');
        expect(loaded && two.characters.worldOf(loaded)?.name).toBe('Newer');
        rename(two, 'b', 'Edited');
        await settle();
        const fresh = await openTab();
        expect(names(fresh)).toEqual(['a', 'Edited']);
        const kept = fresh.characters.characters[0];
        expect(fresh.characters.worldOf(kept)?.name).toBe('Newer');
        expect(fresh.characters.notice).toBeNull();
    });

    it('can still read a character it made itself in that world', async () => {
        const [one, two] = await openTwo();
        two.characters.startNew('w1');
        two.characters.setField('identity.name', 'Made here');
        await settle();
        one.characters.deleteWorld('w1');
        await settle();
        const made = two.characters.characters.find((entry) => entry.fields['identity.name'] === 'Made here');
        expect(made && two.characters.worldOf(made)?.name).toBe('w1');
    });

    it('ignores a changed item it cannot read, and leaves it stored', async () => {
        const [, two] = await openTwo();
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const key = two.storage.itemKey(two.storage.CHARACTERS_KEY, 'a');
        database.data.set(key, '{"order":1,"value":{"id":"a"}}');
        listeners?.forEach((listener) => listener([key]));
        await settle();
        expect(names(two)).toEqual(['a', 'b']);
        expect(database.data.get(key)).toBe('{"order":1,"value":{"id":"a"}}');
    });
});

describe('the World Designer in a second tab', () => {
    it('leaves a draft with unsaved changes alone; saving it wins', async () => {
        const [one, two] = await openTwo();
        two.designer.open('w1');
        two.designer.setSetting('name', 'Draft');
        await one.worlds.saveWorld('w1', { ...testWorld, name: 'Elsewhere' });
        await settle();
        expect(two.designer.loaded?.world.name).toBe('Draft');
        expect(two.designer.dirty).toBe(true);
        expect(await two.designer.save()).toBe(true);
        await settle();
        expect(worldNames(one)).toEqual(['Draft', 'w2']);
    });

    it('shows the newly saved world when it has none, so a later save keeps it', async () => {
        const [one, two] = await openTwo();
        two.designer.open('w1');
        two.designer.selectStep(testWorld.steps.length - 1);
        await one.worlds.saveWorld('w1', { ...testWorld, name: 'Elsewhere', steps: testWorld.steps.slice(0, 1) });
        await settle();
        expect(two.designer.loaded?.world.name).toBe('Elsewhere');
        expect(two.designer.dirty).toBe(false);
        expect(two.designer.stepIndex).toBe(0);
    });

    it('keeps the draft of a deleted world, but refuses to save it', async () => {
        const [one, two] = await openTwo();
        two.designer.open('w1');
        two.designer.setSetting('name', 'Draft');
        one.characters.deleteWorld('w1');
        await settle();
        expect(two.designer.loaded?.world.name).toBe('Draft');
        expect(await two.designer.save()).toBe(false);
        await settle();
        expect(worldNames(await openTab())).toEqual(['w2']);
    });
});
