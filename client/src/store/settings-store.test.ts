import { CHARACTERS_KEY, HOME_SORT_KEY, WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from './settings-store';

describe('settings store', () => {
    beforeEach(() => localStorage.clear());

    it('estimates what the characters and worlds take', () => {
        setActivePinia(createPinia());
        const worlds = ['mine', 'other'].map((id) => ({ ...testWorld, id }));
        testStorage.setItem(CHARACTERS_KEY, '[]');
        testStorage.setItem(WORLDS_KEY, JSON.stringify(worlds));
        const { characters, worlds: size } = useSettingsStore().storageUsage();
        expect(characters).toBe(0);
        // Each item is stored on its own, with its place in the list.
        const text = worlds.map((value, order) => JSON.stringify({ order, value })).join('');
        expect(size).toBe(text.length * 2);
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
