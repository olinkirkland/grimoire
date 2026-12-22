import { CHARACTERS_KEY, HOME_SORT_KEY, WORLDS_KEY } from '@/utils/storage-util';
import { testStorage } from '@/utils/test-storage';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from './settings-store';

describe('settings store', () => {
    beforeEach(() => localStorage.clear());

    it('estimates what the characters and worlds take', () => {
        setActivePinia(createPinia());
        const worlds = JSON.stringify([{ ...testWorld, id: 'mine' }]);
        testStorage.setItem(CHARACTERS_KEY, '[]');
        testStorage.setItem(WORLDS_KEY, worlds);
        expect(useSettingsStore().storageUsage()).toEqual({ characters: 4, worlds: worlds.length * 2 });
    });

    it('counts nothing stored as 0', () => {
        setActivePinia(createPinia());
        expect(useSettingsStore().storageUsage()).toEqual({ characters: 0, worlds: 0 });
    });

    it('remembers how Home sorts, defaulting to last modified', () => {
        setActivePinia(createPinia());
        expect(useSettingsStore().homeSort).toBe('edited');
        useSettingsStore().setHomeSort('name');
        expect(localStorage.getItem(HOME_SORT_KEY)).toBe('name');
        setActivePinia(createPinia());
        expect(useSettingsStore().homeSort).toBe('name');
    });

    it('ignores an unknown saved sort', () => {
        localStorage.setItem(HOME_SORT_KEY, 'level');
        setActivePinia(createPinia());
        expect(useSettingsStore().homeSort).toBe('edited');
    });
});
