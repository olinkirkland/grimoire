import { CHARACTERS_KEY, SETTINGS_KEY, WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from './settings-store';
import { useWorldStore } from './world-store';

const stored = () => JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null') as unknown;

function fresh() {
    setActivePinia(createPinia());
    return useSettingsStore();
}

describe('settings store', () => {
    beforeEach(() => localStorage.clear());

    it('starts on Grimwild Light, not always used, and writes nothing', () => {
        const settings = fresh();
        expect(settings.theme).toBe('grimwild-light');
        expect(settings.alwaysUseTheme).toBe(false);
        expect(settings.notice).toBeNull();
        expect(localStorage.getItem(SETTINGS_KEY)).toBeNull();
    });

    it('saves each change and reads it back', () => {
        const settings = fresh();
        settings.setTheme('woodland');
        settings.setAlwaysUseTheme(true);
        expect(stored()).toEqual({ theme: 'woodland', alwaysUseTheme: true });
        const again = fresh();
        expect(again.theme).toBe('woodland');
        expect(again.alwaysUseTheme).toBe(true);
    });

    it('resets bad stored settings, tells the player and saves the clean copy', () => {
        localStorage.setItem(SETTINGS_KEY, '{"theme":"neon","alwaysUseTheme":true}');
        const settings = fresh();
        expect(settings.theme).toBe('grimwild-light');
        expect(settings.alwaysUseTheme).toBe(true);
        expect(settings.notice).toBe('invalid-settings');
        expect(stored()).toEqual({ theme: 'grimwild-light', alwaysUseTheme: true });
        settings.dismissNotice();
        expect(settings.notice).toBeNull();
    });

    it('resets unreadable JSON', () => {
        localStorage.setItem(SETTINGS_KEY, '{not json');
        expect(fresh().notice).toBe('invalid-settings');
    });

    it("resolves the active theme from the settings and the active world's theme", () => {
        localStorage.setItem(WORLDS_KEY, JSON.stringify([{ ...testWorld, id: 'dark-world', theme: 'grimwild-dark' }]));
        const settings = fresh();
        const worlds = useWorldStore();
        settings.setTheme('woodland');
        expect(settings.activeTheme).toBe('grimwild-light'); // the default world names none
        worlds.setActive('dark-world');
        expect(settings.activeTheme).toBe('grimwild-dark');
        settings.setAlwaysUseTheme(true);
        expect(settings.activeTheme).toBe('woodland');
    });

    it('estimates what the characters and worlds take', () => {
        const worlds = JSON.stringify([{ ...testWorld, id: 'mine' }]);
        localStorage.setItem(CHARACTERS_KEY, '[]');
        localStorage.setItem(WORLDS_KEY, worlds);
        expect(fresh().storageUsage()).toEqual({ characters: 4, worlds: worlds.length * 2 });
    });
});
