import type { Character } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { CHARACTERS_KEY, CURRENT_CHARACTER_KEY, DRAFT_CHARACTER_KEY } from '@/utils/storage-util';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { useCharacterStore } from './character-store';

function savedList(): { id: string; fields: Record<string, unknown> }[] {
    return JSON.parse(localStorage.getItem(CHARACTERS_KEY) ?? 'null') as {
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
        expect(localStorage.getItem(CURRENT_CHARACTER_KEY)).toBe(store.character.id);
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
        store.startNew();
        expect(store.character.fields).toEqual({});
        store.setField('identity.name', 'Bram');
        await nextTick();
        expect(savedList().map((entry) => entry.fields['identity.name'])).toEqual(['Ilsa', 'Bram']);
        expect(store.character.id).not.toBe(first);
    });

    it('loads the saved list and resumes the current character', () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa'), sample('b', 'Bram')]));
        localStorage.setItem(CURRENT_CHARACTER_KEY, 'b');
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['a', 'b']);
        expect(store.character.fields['identity.name']).toBe('Bram');
        expect(store.notice).toBeNull();
    });

    it('opens and edits a chosen character', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa'), sample('b', 'Bram')]));
        const store = useCharacterStore();
        expect(store.select('a')).toBe(true);
        expect(store.select('missing')).toBe(false);
        store.setField('identity.name', 'Ilsa the Bold');
        await nextTick();
        expect(savedList().map((entry) => entry.fields['identity.name'])).toEqual(['Ilsa the Bold', 'Bram']);
    });

    it('deletes a character, and starts afresh if it was the current one', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa'), sample('b', 'Bram')]));
        const store = useCharacterStore();
        store.select('a');
        store.remove('a');
        await nextTick();
        expect(savedList().map((entry) => entry.id)).toEqual(['b']);
        expect(store.character.fields).toEqual({});
        expect(localStorage.getItem(CURRENT_CHARACTER_KEY)).toBeNull();
    });

    it('drops invalid entries and duplicates, keeps the rest and says so', () => {
        const bad = { ...sampleCharacter(), id: 'bad', fields: { path: 'bard' } };
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa'), bad, sample('a', 'Again'), 7]));
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['a']);
        expect(store.notice).toBe('invalid-save');
        expect(savedList().map((entry) => entry.id)).toEqual(['a']);
    });

    it('drops an unreadable or non-list save', () => {
        localStorage.setItem(CHARACTERS_KEY, '{not json');
        expect(useCharacterStore().notice).toBe('invalid-save');
        setActivePinia(createPinia());
        localStorage.setItem(CHARACTERS_KEY, '{}');
        expect(useCharacterStore().notice).toBe('invalid-save');
        expect(savedList()).toEqual([]);
    });

    it('moves the old single draft into the list once', () => {
        localStorage.setItem(DRAFT_CHARACTER_KEY, JSON.stringify(sampleCharacter()));
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['sample-ilsa']);
        expect(localStorage.getItem(DRAFT_CHARACTER_KEY)).toBeNull();
        expect(savedList().map((entry) => entry.id)).toEqual(['sample-ilsa']);
    });

    it('ignores a leftover draft once a list exists', () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa')]));
        localStorage.setItem(DRAFT_CHARACTER_KEY, JSON.stringify(sampleCharacter()));
        const store = useCharacterStore();
        expect(store.characters.map((entry) => entry.id)).toEqual(['a']);
        expect(localStorage.getItem(DRAFT_CHARACTER_KEY)).toBeNull();
    });

    it('drops an invalid old draft and says so', () => {
        localStorage.setItem(DRAFT_CHARACTER_KEY, JSON.stringify({ ...sampleCharacter(), fields: { path: 'bard' } }));
        const store = useCharacterStore();
        expect(store.characters).toEqual([]);
        expect(store.notice).toBe('invalid-save');
        expect(localStorage.getItem(DRAFT_CHARACTER_KEY)).toBeNull();
    });

    it('saves only answers that are still valid', async () => {
        const store = useCharacterStore();
        store.setField('path', 'wizard');
        store.setField('talents.spellcraft.theorems', ['Slime Wall']);
        store.setField('talents.mastered-theorem.theorem', 'Gone');
        await nextTick();
        expect(savedList()[0].fields).toEqual({ path: 'wizard', 'talents.spellcraft.theorems': ['Slime Wall'] });
    });

    it('fills the world snapshot when it saves', async () => {
        const store = useCharacterStore();
        store.setField('path', 'wizard');
        await nextTick();
        const saved = JSON.parse(localStorage.getItem(CHARACTERS_KEY) ?? '[]') as {
            worldSnapshot: { paths: { id: string }[] };
        }[];
        expect(saved[0]?.worldSnapshot.paths.map((path) => path.id)).toEqual(['wizard']);
    });

    it('adds a character from outside, with a new id if its id is taken', () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa')]));
        const store = useCharacterStore();
        const incoming = { ...sample('a', 'Bran'), schemaVersion: 1 as const, fields: { 'identity.name': 'Bran' } };
        const id = store.add(incoming);
        expect(id).not.toBe('a');
        expect(store.add({ ...incoming, id: 'b' })).toBe('b');
        expect(store.characters.map((entry) => entry.id)).toEqual(['a', id, 'b']);
    });
});
