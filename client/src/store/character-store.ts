import type { Character, FieldValue } from '@/schema';
import { defineStore } from 'pinia';
import { v4 as uuid } from 'uuid';
import { ref } from 'vue';
import { useWorldStore } from './world-store';

/** The character being made. In memory only: saving it is the player flow's job (#60). */
export const useCharacterStore = defineStore('character', () => {
    const worldStore = useWorldStore();

    const character = ref<Character>(blank());

    function blank(): Character {
        return {
            schemaVersion: 1,
            id: uuid(),
            worldId: worldStore.world?.id ?? '',
            worldSnapshot: {},
            fields: {}
        };
    }

    function setField(bind: string, value: FieldValue) {
        character.value.fields[bind] = value;
    }

    function reset() {
        character.value = blank();
    }

    return { character, setField, reset };
});
