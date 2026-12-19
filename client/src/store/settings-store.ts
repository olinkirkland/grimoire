import { CHARACTERS_KEY, storedBytes, WORLDS_KEY } from '@/utils/storage-util';
import { defineStore } from 'pinia';

/** About how much each kind of saved data takes in localStorage, in bytes. */
export interface StorageUsage {
    characters: number;
    worlds: number;
}

/** What app Settings shows about this browser's saved data. The theme comes from the active world (utils/theme.ts). */
export const useSettingsStore = defineStore('settings', () => {
    /** What the saved characters and worlds take now. Read when asked, since storage isn't reactive. */
    function storageUsage(): StorageUsage {
        return { characters: storedBytes(CHARACTERS_KEY), worlds: storedBytes(WORLDS_KEY) };
    }

    return { storageUsage };
});
