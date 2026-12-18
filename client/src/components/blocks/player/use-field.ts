import type { World } from '@/schema';
import type { FieldValue } from '@/schema/character';
import { isEmptyValue } from '@/utils/character-fields';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';

/** What player views read and write: the answers, the world they come from, and a way to write an answer. */
export interface FieldContext {
    fields: ComputedRef<Readonly<Record<string, FieldValue>>>;
    world: ComputedRef<World | null>;
    /** Writes a value, or removes the field when the value is empty. */
    write: (bind: string, value: FieldValue | undefined) => void;
}

const fieldContextKey: InjectionKey<FieldContext> = Symbol('field-context');

/**
 * Makes the player views below this component read and write `context` instead of the current character
 * and the active world. The World Designer uses it to run its draft world with answers kept in memory.
 */
export function provideFieldContext(context: FieldContext) {
    provide(fieldContextKey, context);
}

/** The character's answers and the world, for player views (or what an ancestor provided instead). */
export function useCharacterFields(): FieldContext {
    const provided = inject(fieldContextKey, null);
    if (provided) return provided;
    const characterStore = useCharacterStore();
    const worldStore = useWorldStore();
    const fields = computed(() => characterStore.character.fields);
    const world = computed((): World | null => worldStore.world);

    /** Writes a value, or removes the field when the value is empty. */
    function write(bind: string, value: FieldValue | undefined) {
        if (isEmptyValue(value)) characterStore.clearField(bind);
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
