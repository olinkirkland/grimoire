import type { World } from '@/schema';
import type { FieldValue } from '@/schema/character';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { computed, type ComputedRef } from 'vue';

/** The character's answers and the world, for player views. */
export function useCharacterFields() {
    const characterStore = useCharacterStore();
    const worldStore = useWorldStore();
    const fields = computed(() => characterStore.character.fields);
    const world = computed((): World | null => worldStore.world);

    /** Writes a value, or removes the field when the value is empty. */
    function write(bind: string, value: FieldValue | undefined) {
        if (value === undefined || value === '' || (Array.isArray(value) && value.length === 0))
            characterStore.clearField(bind);
        else characterStore.setField(bind, value);
    }

    return { fields, world, write };
}

/** The value at `bind` if it is a string, else ''. */
export function useStringField(bind: () => string): ComputedRef<string> {
    const { fields } = useCharacterFields();
    return computed(() => {
        const value = fields.value[bind()];
        return typeof value === 'string' ? value : '';
    });
}

/** The value at `bind` as a list of strings (a single string becomes a one-item list). */
export function useStringListField(bind: () => string): ComputedRef<string[]> {
    const { fields } = useCharacterFields();
    return computed(() => {
        const value = fields.value[bind()];
        if (typeof value === 'string') return [value];
        return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
    });
}
