import type { TextSelectionState } from '@/utils/markdown-edit';

/** Typing with shorter pauses than this (in ms) is one step. */
const TYPING_PAUSE = 500;

/**
 * Undo and redo for one text field, as whole texts with their selection, so they work the same (and across a switch)
 * in rich text and Markdown. Call `record` with the state before each change.
 */
export function useTextHistory() {
    let past: TextSelectionState[] = [];
    let future: TextSelectionState[] = [];
    let lastTyped = -Infinity;

    function record(before: TextSelectionState, typing: boolean) {
        const now = performance.now();
        const continues = typing && now - lastTyped < TYPING_PAUSE;
        if (!continues) past = [...past, before];
        future = [];
        lastTyped = typing ? now : -Infinity;
    }

    /** The state to go back to, or null. `current` is what a redo returns to. */
    function undo(current: TextSelectionState): TextSelectionState | null {
        const state = past[past.length - 1];
        if (!state) return null;
        past = past.slice(0, -1);
        future = [...future, current];
        lastTyped = -Infinity;
        return state;
    }

    function redo(current: TextSelectionState): TextSelectionState | null {
        const state = future[future.length - 1];
        if (!state) return null;
        future = future.slice(0, -1);
        past = [...past, current];
        lastTyped = -Infinity;
        return state;
    }

    function reset() {
        past = [];
        future = [];
        lastTyped = -Infinity;
    }

    return { record, undo, redo, reset };
}
