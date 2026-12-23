import type { Character } from '@/schema';
import { testStorage } from '@/test/test-storage';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { CHARACTERS_KEY } from '@/utils/storage/storage-util';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { useCharacterStore } from './character-store';

function savedList(): Record<string, unknown>[] {
    return JSON.parse(testStorage.getItem(CHARACTERS_KEY) ?? 'null') as Record<string, unknown>[];
}

function sample(id: string, name: string) {
    const character = sampleCharacter();
    return { ...character, id, fields: { ...character.fields, 'identity.name': name } };
}

describe('character store: editedAt', () => {
    beforeEach(() => {
        localStorage.clear();
        setActivePinia(createPinia());
    });

    it('stamps editedAt on every edit and keeps it when saved', async () => {
        vi.useFakeTimers();
        try {
            vi.setSystemTime(new Date('2026-03-01T10:00:00.000Z'));
            const store = useCharacterStore();
            store.setField('identity.name', 'Ilsa');
            expect(store.character.editedAt).toBe('2026-03-01T10:00:00.000Z');
            vi.setSystemTime(new Date('2026-03-02T12:30:00.000Z'));
            store.clearField('identity.name');
            expect(store.character.editedAt).toBe('2026-03-02T12:30:00.000Z');
            await nextTick();
            expect(savedList()[0]).toMatchObject({ editedAt: '2026-03-02T12:30:00.000Z' });

            vi.setSystemTime(new Date('2026-03-03T08:00:00.000Z'));
            const id = store.add(sample('b', 'Bram') as Character);
            expect(store.characters.find((entry) => entry.id === id)?.editedAt).toBe('2026-03-03T08:00:00.000Z');
        } finally {
            vi.useRealTimers();
        }
    });

    it('reads characters saved without editedAt and does not stamp them when untouched', async () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sample('a', 'Ilsa')]));
        const store = useCharacterStore();
        expect(store.characters[0]?.editedAt).toBeUndefined();
        await nextTick();
        expect(store.characters[0]?.editedAt).toBeUndefined();
    });
});
