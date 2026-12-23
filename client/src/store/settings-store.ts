import { DEFAULT_CHARACTER_SORT, isCharacterSort, type CharacterSort } from '@/utils/character/character-sort';
import { CHARACTERS_KEY, readHomeSort, storedBytes, WORLDS_KEY, writeHomeSort } from '@/utils/storage/storage-util';
import { defineStore } from 'pinia';
import { ref } from 'vue';

/** About how much each kind of saved data takes in storage, in bytes (estimated from its JSON text). */
export interface StorageUsage {
    characters: number;
    worlds: number;
}

/**
 * App preferences kept in this browser, and what app Settings shows about its saved data. The theme comes from
 * the active world (utils/ui/theme.ts).
 */
export const useSettingsStore = defineStore('settings', () => {
    /** What the saved characters and worlds take now. Read when asked, since storage isn't reactive. */
    function storageUsage(): StorageUsage {
        return { characters: storedBytes(CHARACTERS_KEY), worlds: storedBytes(WORLDS_KEY) };
    }

    /** How Home sorts the characters; remembered, and an unknown saved value falls back to the default. */
    const stored = readHomeSort();
    const homeSort = ref<CharacterSort>(isCharacterSort(stored) ? stored : DEFAULT_CHARACTER_SORT);

    function setHomeSort(sort: CharacterSort) {
        homeSort.value = sort;
        writeHomeSort(sort);
    }

    return { storageUsage, homeSort, setHomeSort };
});
