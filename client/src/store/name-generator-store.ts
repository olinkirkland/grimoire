import { defineStore } from 'pinia';
import { ref } from 'vue';

/**
 * Which lists players ticked in each Markov Suggestion (name generator), by the input's bind. Kept for the session
 * (in memory), so moving between steps keeps the choice; a bind with no entry uses the designer's `ticked`.
 */
export const useNameGeneratorStore = defineStore('name-generator', () => {
    const ticked = ref<Record<string, string[]>>({});

    /** The ticked lists of `bind`, or `fallback` until players change them. */
    function tickedFor(bind: string, fallback: readonly string[]): string[] {
        return ticked.value[bind] ?? [...fallback];
    }

    function setTicked(bind: string, ids: readonly string[]) {
        ticked.value = { ...ticked.value, [bind]: [...ids] };
    }

    return { ticked, tickedFor, setTicked };
});
