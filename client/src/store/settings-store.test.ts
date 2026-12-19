import { CHARACTERS_KEY, WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from './settings-store';

describe('settings store', () => {
    beforeEach(() => localStorage.clear());

    it('estimates what the characters and worlds take', () => {
        setActivePinia(createPinia());
        const worlds = JSON.stringify([{ ...testWorld, id: 'mine' }]);
        localStorage.setItem(CHARACTERS_KEY, '[]');
        localStorage.setItem(WORLDS_KEY, worlds);
        expect(useSettingsStore().storageUsage()).toEqual({ characters: 4, worlds: worlds.length * 2 });
    });

    it('counts nothing stored as 0', () => {
        setActivePinia(createPinia());
        expect(useSettingsStore().storageUsage()).toEqual({ characters: 0, worlds: 0 });
    });
});
