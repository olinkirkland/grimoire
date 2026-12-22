import type { Character } from '@/schema';
import { testStorage } from '@/utils/test-storage';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { memoryBackend } from '@/utils/idb';
import {
    flushStorage,
    setStorageBackend,
    CHARACTERS_KEY,
    CURRENT_CHARACTER_KEY,
    DRAFT_CHARACTER_KEY,
    LAST_PAGES_KEY,
    WORLDS_KEY
} from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { useCharacterStore } from './character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

function savedList(): { id: string; fields: Record<string, unknown> }[] {
    return JSON.parse(testStorage.getItem(CHARACTERS_KEY) ?? 'null') as {
        id: string;
        fields: Record<string, unknown>;
    }[];
}

function sample(id: string, name: string) {
    const character = sampleCharacter();
    return { ...character, id, fields: { ...character.fields, 'identity.name': name } };
}

describe('character store', () => {
    beforeEach(() => {
        localStorage.clear();
        setActivePinia(createPinia());
        vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    it('starts blank and keeps a new character out of the list until its first answer', async () => {
        const store = useCharacterStore();
        expect(store.character.fields).toEqual({});
        expect(store.characters).toEqual([]);

        store.setField('identity.name', 'Ilsa');
        await nextTick();
        expect(store.characters).toHaveLength(1);
        expect(savedList()).toMatchObject([{ worldId: 'test-world', fields: { 'identity.name': 'Ilsa' } }]);
        expect(testStorage.getItem(CURRENT_CHARACTER_KEY)).toBe(store.character.id);
    });

    it('drops the answers of a talent the path switch removed, and a re-pick starts empty', () => {
        const store = useCharacterStore();
        store.add(sample('a', 'Ilsa') as Character);
        store.select('a');
        store.setField('path', 'fighter');
        expect(store.character.fields['talents.spellcraft.theorems']).toBeUndefined();
        expect(store.character.fields['talents.mastered-theorem.theorem']).toBeUndefined();
        store.setField('path', 'wizard');
        store.setField('talents.chosen', ['spellcraft']);
        expect(store.character.fields['talents.spellcraft.theorems']).toBeUndefined();
        expect(store.character.fields['identity.name']).toBe('Ilsa');
    });

    it('keeps every character: a new one joins the list beside the old', async () => {
        const store = useCharacterStore();
        store.setField('identity.name', 'Ilsa');
        const first = store.character.id;
        store.startNew(DEFAULT_WORLD_ID);
        expect(store.character.fields).toEqual({});
        store.setField('identity.name', 'Bram');
        await nextTick();
        expect(savedList().map((entry) => entry.fields['identity.name'])).toEqual(['Ilsa', 'Bram']);
        expect(store.character.id).not.toBe(first);
    });

    it('loads the saved list and resumes the current character', () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa'), sample('b', 'Bram')]));
        testStorage.setItem(CURRENT_CHARACTER_KEY, 'b');
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['a', 'b']);
        expect(store.character.fields['identity.name']).toBe('Bram');
        expect(store.notice).toBeNull();
    });

    it('opens and edits a chosen character', async () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa'), sample('b', 'Bram')]));
        const store = useCharacterStore();
        expect(store.select('a')).toBe(true);
        expect(store.select('missing')).toBe(false);
        store.setField('identity.name', 'Ilsa the Bold');
        await nextTick();
        expect(savedList().map((entry) => entry.fields['identity.name'])).toEqual(['Ilsa the Bold', 'Bram']);
    });

    it('deletes a character, and starts afresh if it was the current one', async () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa'), sample('b', 'Bram')]));
        const store = useCharacterStore();
        store.select('a');
        store.remove('a');
        await nextTick();
        expect(savedList().map((entry) => entry.id)).toEqual(['b']);
        expect(store.character.fields).toEqual({});
        expect(testStorage.getItem(CURRENT_CHARACTER_KEY)).toBeNull();
    });

    it('drops invalid entries and duplicates, keeps the rest and says so', () => {
        const bad = { ...sampleCharacter(), id: 'bad', fields: { path: 'bard' } };
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa'), bad, sample('a', 'Again'), 7]));
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['a']);
        expect(store.notice).toBe('invalid-save');
        expect(savedList().map((entry) => entry.id)).toEqual(['a']);
    });

    it('loads a character whose portrait is an old flat id without that portrait, and says nothing', () => {
        const old = sample('a', 'Ilsa');
        testStorage.setItem(
            CHARACTERS_KEY,
            JSON.stringify([{ ...old, fields: { ...old.fields, 'identity.portrait': 'dwarf-cleric' } }])
        );
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['a']);
        expect(store.notice).toBeNull();
        expect(store.characters[0].fields).not.toHaveProperty('identity.portrait');
        expect(store.characters[0].fields).toEqual(old.fields);
    });

    it('drops an unreadable or non-list save', () => {
        testStorage.setItem(CHARACTERS_KEY, '{not json');
        expect(useCharacterStore().notice).toBe('invalid-save');
        setActivePinia(createPinia());
        testStorage.setItem(CHARACTERS_KEY, '{}');
        expect(useCharacterStore().notice).toBe('invalid-save');
        expect(savedList()).toEqual([]);
    });

    it('moves the old single draft into the list once', () => {
        testStorage.setItem(DRAFT_CHARACTER_KEY, JSON.stringify(sampleCharacter()));
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['sample-ilsa']);
        expect(testStorage.getItem(DRAFT_CHARACTER_KEY)).toBeNull();
        expect(savedList().map((entry) => entry.id)).toEqual(['sample-ilsa']);
    });

    it('ignores a leftover draft once a list exists', () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa')]));
        testStorage.setItem(DRAFT_CHARACTER_KEY, JSON.stringify(sampleCharacter()));
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['a']);
        expect(testStorage.getItem(DRAFT_CHARACTER_KEY)).toBeNull();
    });

    it('drops an invalid old draft and says so', () => {
        testStorage.setItem(DRAFT_CHARACTER_KEY, JSON.stringify({ ...sampleCharacter(), fields: { path: 'bard' } }));
        const store = useCharacterStore();
        expect(store.characters).toEqual([]);
        expect(store.notice).toBe('invalid-save');
        expect(testStorage.getItem(DRAFT_CHARACTER_KEY)).toBeNull();
    });

    it('saves only answers that are still valid', async () => {
        const store = useCharacterStore();
        store.setField('path', 'wizard');
        store.setField('talents.spellcraft.theorems', ['Slime Wall']);
        store.setField('talents.mastered-theorem.theorem', 'Gone');
        await nextTick();
        expect(savedList()[0].fields).toEqual({ path: 'wizard', 'talents.spellcraft.theorems': ['Slime Wall'] });
    });

    it('keeps a character of a deleted world, read from its snapshot', async () => {
        const mine = { ...testWorld, id: 'mine', name: 'Mine' };
        testStorage.setItem(WORLDS_KEY, JSON.stringify([mine]));
        const worlds = useWorldStore();
        const store = useCharacterStore();
        store.startNew('mine');
        store.setField('identity.name', 'Ilsa');
        store.setField('path', 'wizard');
        await nextTick();
        expect(savedList()[0]).toMatchObject({ worldId: 'mine' });

        worlds.remove('mine');
        await nextTick();
        expect(savedList()).toHaveLength(1);

        // A fresh load (a reload of the app) still has it.
        setActivePinia(createPinia());
        const reloaded = useCharacterStore();
        expect(reloaded.characters.map((character) => character.fields['identity.name'])).toEqual(['Ilsa']);
        expect(reloaded.notice).toBeNull();
        expect(savedList()).toHaveLength(1);
        expect(reloaded.worldOf(reloaded.characters[0])?.name).toBe('Mine');
    });

    it('keeps a character that carries no world copy yet when its world is deleted', async () => {
        const mine = { ...testWorld, id: 'mine', name: 'Mine' };
        testStorage.setItem(WORLDS_KEY, JSON.stringify([mine]));
        const old = { ...sample('a', 'Ilsa'), worldId: 'mine', worldSnapshot: {} };
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([old]));
        const worlds = useWorldStore();
        const store = useCharacterStore();
        expect(store.characters).toHaveLength(1);

        store.keepWorld('mine');
        worlds.remove('mine');
        await nextTick();
        expect(store.worldOf(store.characters[0])?.name).toBe('Mine');

        setActivePinia(createPinia());
        const reloaded = useCharacterStore();
        expect(reloaded.characters).toHaveLength(1);
        expect(reloaded.worldOf(reloaded.characters[0])?.name).toBe('Mine');
    });

    it('keeps a character of a deleted world through a reload, even after another character is edited', async () => {
        const mine = { ...testWorld, id: 'mine', name: 'Mine' };
        testStorage.setItem(WORLDS_KEY, JSON.stringify([mine]));
        const old = { ...sample('a', 'Ilsa'), worldId: 'mine', worldSnapshot: {} };
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([old, sample('b', 'Bram')]));
        const store = useCharacterStore();
        expect(store.characters).toHaveLength(2);

        expect(store.deleteWorld('mine')).toBe(true);
        store.select('b');
        store.setField('identity.name', 'Bramble');
        await nextTick();

        setActivePinia(createPinia());
        const reloaded = useCharacterStore();
        expect(reloaded.notice).toBeNull();
        expect(reloaded.characters).toHaveLength(2);
        expect(reloaded.worldOf(reloaded.characters.find((entry) => entry.id === 'a')!)?.name).toBe('Mine');
    });

    it('fills the world snapshot when it saves', async () => {
        const store = useCharacterStore();
        store.setField('path', 'wizard');
        await nextTick();
        const saved = JSON.parse(testStorage.getItem(CHARACTERS_KEY) ?? '[]') as {
            worldSnapshot: { paths: { id: string }[] };
        }[];
        expect(saved[0]?.worldSnapshot.paths.map((path) => path.id)).toEqual(['wizard']);
    });

    it('adds a character from outside, with a new id if its id is taken', () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa')]));
        const store = useCharacterStore();
        const incoming = { ...sample('a', 'Bran'), schemaVersion: 1 as const, fields: { 'identity.name': 'Bran' } };
        const id = store.add(incoming);
        expect(id).not.toBe('a');
        expect(store.add({ ...incoming, id: 'b' })).toBe('b');
        expect(store.characters.map((entry) => entry.id)).toEqual(['a', id, 'b']);
    });

    describe('last page', () => {
        it('remembers the page of a saved character outside the character itself', async () => {
            const store = useCharacterStore();
            store.add(sample('a', 'Ilsa') as Character);
            store.rememberPage('a', { kind: 'step', id: 'identity' });
            expect(JSON.parse(testStorage.getItem(LAST_PAGES_KEY) ?? 'null')).toEqual({
                a: { kind: 'step', id: 'identity' }
            });
            await nextTick();
            expect(savedList()[0]).not.toHaveProperty('lastPage');
            setActivePinia(createPinia());
            expect(useCharacterStore().lastPage('a')).toEqual({ kind: 'step', id: 'identity' });
        });

        it('has none for a new character, and does not remember an unsaved one', () => {
            const store = useCharacterStore();
            store.rememberPage(store.character.id, { kind: 'step', id: 'identity' });
            expect(store.lastPage(store.character.id)).toBeNull();
            expect(testStorage.getItem(LAST_PAGES_KEY)).toBeNull();
        });

        it("forgets a character's page when it is deleted", () => {
            const store = useCharacterStore();
            store.add(sample('a', 'Ilsa') as Character);
            store.add(sample('b', 'Bo') as Character);
            store.rememberPage('a', { kind: 'done', id: 'done' });
            store.rememberPage('b', { kind: 'done', id: 'done' });
            store.remove('a');
            expect(store.lastPage('a')).toBeNull();
            expect(JSON.parse(testStorage.getItem(LAST_PAGES_KEY) ?? 'null')).toEqual({
                b: { kind: 'done', id: 'done' }
            });
        });

        it('ignores malformed stored pages and pages of characters that are gone', () => {
            testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa')]));
            testStorage.setItem(
                LAST_PAGES_KEY,
                JSON.stringify({ a: { kind: 'bogus', id: 'x' }, b: { kind: 'step', id: 'x' }, c: 7 })
            );
            const store = useCharacterStore();
            expect(store.lastPage('a')).toBeNull();
            expect(store.lastPage('b')).toBeNull();
            testStorage.setItem(LAST_PAGES_KEY, '{not json');
            setActivePinia(createPinia());
            expect(useCharacterStore().lastPage('a')).toBeNull();
        });
    });

    it('edits a character of any library world in its own world, and resumes it', () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([{ ...testWorld, id: 'other-world', name: 'Other' }]));
        const other = { ...sample('o', 'Bram'), worldId: 'other-world' };
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa'), other]));
        testStorage.setItem(CURRENT_CHARACTER_KEY, 'o');
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['a', 'o']);
        // The last character is resumed whatever its world.
        expect(store.character.id).toBe('o');
        expect(store.world?.name).toBe('Other');
        expect(store.select('a')).toBe(true);
        expect(store.world?.id).toBe(DEFAULT_WORLD_ID);
        expect(store.select('missing')).toBe(false);
    });

    it('starts a new character in the world asked for', () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([{ ...testWorld, id: 'other-world', name: 'Other' }]));
        const store = useCharacterStore();
        store.startNew('other-world');
        expect(store.character.worldId).toBe('other-world');
        expect(store.world?.name).toBe('Other');
        expect(store.character.fields).toEqual({});
    });

    it('can only view, not edit, a character whose world left the library, and starts over if its world goes', async () => {
        const mine = { ...testWorld, id: 'mine', name: 'Mine' };
        testStorage.setItem(WORLDS_KEY, JSON.stringify([mine]));
        const store = useCharacterStore();
        store.startNew('mine');
        store.setField('identity.name', 'Ilsa');
        const id = store.character.id;
        useWorldStore().remove('mine');
        await nextTick();
        // The flow leaves the deleted world's character; it stays in the list, readable from its snapshot.
        expect(store.character.id).not.toBe(id);
        expect(store.character.worldId).toBe(DEFAULT_WORLD_ID);
        expect(store.select(id)).toBe(false);
    });

    it('saves characters nobody edited as they were read', async () => {
        const untouched = { ...sample('a', 'Ilsa'), worldSnapshot: { kept: true } };
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([untouched, sample('b', 'Bram')]));
        const store = useCharacterStore();
        store.select('b');
        store.setField('identity.name', 'Bramble');
        await nextTick();
        const [first, second] = JSON.parse(testStorage.getItem(CHARACTERS_KEY) ?? '[]') as {
            worldSnapshot: Record<string, unknown>;
        }[];
        expect(first?.worldSnapshot).toEqual({ kept: true });
        expect(second?.worldSnapshot.world).toMatchObject({ id: 'test-world' });
    });

    it('tells the player when a character could not be saved', async () => {
        const backend = memoryBackend();
        backend.write = () => Promise.reject(new DOMException('full', 'QuotaExceededError'));
        setStorageBackend(backend, true);
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const store = useCharacterStore();
        store.setField('identity.name', 'Ilsa');
        await nextTick();
        await flushStorage();
        expect(store.notice).toBe('save-failed');
        vi.restoreAllMocks();
    });
});
