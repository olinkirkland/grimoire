import { parseCharacter, type Character, type FieldValue } from '@/schema';
import { validFields } from '@/utils/character-fields';
import { clearDraftCharacter, readDraftCharacter, writeDraftCharacter } from '@/utils/storage-util';
import { defineStore } from 'pinia';
import { v4 as uuid } from 'uuid';
import { ref, watch } from 'vue';
import { useWorldStore } from './world-store';

/** Something about saving the player should hear about. */
export type CharacterNotice = 'invalid-save' | 'save-failed';

/** The character being made, saved to localStorage as it changes. */
export const useCharacterStore = defineStore('character', () => {
    const worldStore = useWorldStore();

    const notice = ref<CharacterNotice | null>(null);
    const character = ref<Character>(loadDraft());

    function blank(): Character {
        return {
            schemaVersion: 1,
            id: uuid(),
            worldId: worldStore.world?.id ?? '',
            worldSnapshot: {},
            fields: {}
        };
    }

    /** The saved draft if it is valid for the current world; otherwise a blank character. */
    function loadDraft(): Character {
        const stored = readDraftCharacter();
        if (stored.status === 'empty' || !worldStore.world) return blank();
        const result = stored.status === 'ok' ? parseCharacter(stored.value, worldStore.world) : null;
        if (result?.ok) return result.value;
        if (result) console.warn('Dropped an invalid saved character', result.errors);
        clearDraftCharacter();
        notice.value = 'invalid-save';
        return blank();
    }

    function save() {
        const world = worldStore.world;
        if (!world) return;
        const draft: Character = { ...character.value, fields: validFields(character.value.fields, world) };
        if (!writeDraftCharacter(draft)) notice.value = 'save-failed';
    }

    watch(character, save, { deep: true });

    function setField(bind: string, value: FieldValue) {
        character.value.fields[bind] = value;
    }

    function clearField(bind: string) {
        delete character.value.fields[bind];
    }

    function reset() {
        character.value = blank();
    }

    function dismissNotice() {
        notice.value = null;
    }

    return { character, notice, setField, clearField, reset, dismissNotice };
});
