import type { TextSelectionState } from '@/utils/markdown-edit';
import { computed, shallowRef } from 'vue';

/** Typing with shorter pauses than this (in ms) is one step. */
const TYPING_PAUSE = 500;

/**
 * Undo and redo for one text field, as whole texts with their selection, so they work the same (and across a switch)
 * in rich text and Markdown. Call `record` with the state before each change.
 */
export function useTextHistory() {
    const past = shallowRef<TextSelectionState[]>([]);
    const future = shallowRef<TextSelectionState[]>([]);
    let lastTyped = -Infinity;

    function record(before: TextSelectionState, typing: boolean) {
        const now = performance.now();
        const continues = typing && now - lastTyped < TYPING_PAUSE;
        if (!continues) past.value = [...past.value, before];
        future.value = [];
        lastTyped = typing ? now : -Infinity;
    }

    /** The state to go back to, or null. `current` is what a redo returns to. */
    function undo(current: TextSelectionState): TextSelectionState | null {
        const state = past.value[past.value.length - 1];
        if (!state) return null;
        past.value = past.value.slice(0, -1);
        future.value = [...future.value, current];
        lastTyped = -Infinity;
        return state;
    }

    function redo(current: TextSelectionState): TextSelectionState | null {
        const state = future.value[future.value.length - 1];
        if (!state) return null;
        future.value = future.value.slice(0, -1);
        past.value = [...past.value, current];
        lastTyped = -Infinity;
        return state;
    }

    function reset() {
        past.value = [];
        future.value = [];
        lastTyped = -Infinity;
    }

    const canUndo = computed(() => past.value.length > 0);
    const canRedo = computed(() => future.value.length > 0);
    return { record, undo, redo, reset, canUndo, canRedo };
}
