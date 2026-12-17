import { parseWorld, type ValidationError, type World } from '@/schema';
import testWorld from '@/worlds/test-world.json';
import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';

/** The active world. For now always the bundled test world. */
export const useWorldStore = defineStore('world', () => {
    /** The document as loaded, valid or not, so the inspector can show it either way. */
    const raw = shallowRef<unknown>(null);
    const world = shallowRef<World | null>(null);
    const errors = shallowRef<ValidationError[]>([]);

    function load(input: unknown) {
        raw.value = input;
        const result = parseWorld(input);
        world.value = result.ok ? result.value : null;
        errors.value = result.ok ? [] : result.errors;
    }

    const isValid = computed(() => world.value !== null);

    load(testWorld);

    return { raw, world, errors, isValid, load };
});
