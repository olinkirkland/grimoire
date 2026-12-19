import { CHARACTERS_KEY, readSettings, storedBytes, WORLDS_KEY, writeSettings } from '@/utils/storage-util';
import { resolveTheme, type ThemeId } from '@/utils/theme';
import { parseStoredSettings, type AppSettings } from '@/utils/theme-settings';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { useWorldStore } from './world-store';

/** Something about the settings the player should hear about. */
export type SettingsNotice = 'invalid-settings' | 'settings-save-failed';

/** About how much each kind of saved data takes in localStorage, in bytes. */
export interface StorageUsage {
    characters: number;
    worlds: number;
}

/** The app-wide settings (kept in localStorage) and the theme they and the active world pick. */
export const useSettingsStore = defineStore('settings', () => {
    const worldStore = useWorldStore();
    const notice = ref<SettingsNotice | null>(null);
    const theme = ref<ThemeId>('grimwild-light');
    const alwaysUseTheme = ref(false);

    /** The theme to show: the app's when "always use" is on, else the active world's, else Grimwild Light. */
    const activeTheme = computed((): ThemeId =>
        resolveTheme({
            appTheme: theme.value,
            alwaysUseAppTheme: alwaysUseTheme.value,
            worldTheme: worldStore.world.theme
        })
    );

    function current(): AppSettings {
        return { theme: theme.value, alwaysUseTheme: alwaysUseTheme.value };
    }

    function load() {
        const { settings, dropped } = parseStoredSettings(readSettings());
        theme.value = settings.theme;
        alwaysUseTheme.value = settings.alwaysUseTheme;
        if (dropped) {
            notice.value = 'invalid-settings';
            save();
        }
    }

    function save() {
        if (!writeSettings({ ...current() })) notice.value = 'settings-save-failed';
    }

    function setTheme(id: ThemeId) {
        theme.value = id;
        save();
    }

    function setAlwaysUseTheme(on: boolean) {
        alwaysUseTheme.value = on;
        save();
    }

    /** What the saved characters and worlds take now. Read when asked, since storage isn't reactive. */
    function storageUsage(): StorageUsage {
        return { characters: storedBytes(CHARACTERS_KEY), worlds: storedBytes(WORLDS_KEY) };
    }

    function dismissNotice() {
        notice.value = null;
    }

    load();

    return {
        theme,
        alwaysUseTheme,
        activeTheme,
        notice,
        setTheme,
        setAlwaysUseTheme,
        storageUsage,
        dismissNotice
    };
});
