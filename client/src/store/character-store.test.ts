import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { DRAFT_CHARACTER_KEY } from '@/utils/storage-util';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { useCharacterStore } from './character-store';

describe('character store', () => {
    beforeEach(() => {
        localStorage.clear();
        setActivePinia(createPinia());
    });

    it('starts blank and saves changes under its own key', async () => {
        const store = useCharacterStore();
        expect(store.character.fields).toEqual({});
        store.setField('identity.name', 'Ilsa');
        await nextTick();
        const saved: unknown = JSON.parse(localStorage.getItem(DRAFT_CHARACTER_KEY) ?? 'null');
        expect(saved).toMatchObject({ worldId: 'test-world', fields: { 'identity.name': 'Ilsa' } });
    });

    it('loads a valid saved character', () => {
        localStorage.setItem(DRAFT_CHARACTER_KEY, JSON.stringify(sampleCharacter()));
        const store = useCharacterStore();
        expect(store.character.id).toBe('sample-ilsa');
        expect(store.notice).toBeNull();
    });

    it('drops an invalid save and says so', () => {
        localStorage.setItem(DRAFT_CHARACTER_KEY, JSON.stringify({ ...sampleCharacter(), fields: { path: 'bard' } }));
        const store = useCharacterStore();
        expect(store.character.fields).toEqual({});
        expect(store.notice).toBe('invalid-save');
        expect(localStorage.getItem(DRAFT_CHARACTER_KEY)).toBeNull();
    });

    it('drops unreadable JSON', () => {
        localStorage.setItem(DRAFT_CHARACTER_KEY, '{not json');
        expect(useCharacterStore().notice).toBe('invalid-save');
    });

    it('saves only answers that are still valid', async () => {
        const store = useCharacterStore();
        store.setField('path', 'wizard');
        store.setField('talents.spellcraft.theorems', ['Slime Wall']);
        store.setField('talents.mastered-theorem.theorem', 'Gone');
        await nextTick();
        const saved = JSON.parse(localStorage.getItem(DRAFT_CHARACTER_KEY) ?? '{}') as { fields: object };
        expect(saved.fields).toEqual({ path: 'wizard', 'talents.spellcraft.theorems': ['Slime Wall'] });
    });
});
