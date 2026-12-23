import { documentText } from '@/utils/designer/designer-draft';
import type { WorldDocument } from '@/utils/world/world-library';
import { ref, type ShallowRef } from 'vue';

/** How many steps the Designer remembers. */
export const HISTORY_LIMIT = 100;

/**
 * Undo and redo for the Designer's draft. The draft is replaced, never changed in place, so each step is a whole past
 * draft (they share most of their structure). The store calls `record` from its `update()`, so every change is covered.
 *
 * A change that leaves the document's text the same adds no step. Changes made between `begin` and `end` (or inside
 * `group`) are one step; a step that ends where it began leaves no entry. A new change clears redo.
 */
export function createDesignerHistory(draft: ShallowRef<WorldDocument | null>) {
    let past: WorldDocument[] = [];
    let future: WorldDocument[] = [];
    const undoCount = ref(0);
    const redoCount = ref(0);

    /** How many `begin`s are open; while any is, changes join one step. */
    let depth = 0;
    /** The draft when the outermost `begin` came, and whether that step already has its entry. */
    let base: WorldDocument | null = null;
    let pushed = false;

    function sync() {
        undoCount.value = past.length;
        redoCount.value = future.length;
    }

    function push(previous: WorldDocument) {
        past.push(previous);
        if (past.length > HISTORY_LIMIT) past.shift();
        future = [];
        sync();
    }

    /** Notes that the draft went from `previous` to `next`. */
    function record(previous: WorldDocument, next: WorldDocument) {
        if (previous === next || documentText(previous) === documentText(next)) return;
        if (depth === 0) return push(previous);
        if (pushed) return;
        pushed = true;
        push(previous);
    }

    /** Starts a step that lasts until the matching `end` (for typing in a field, or a drag). Calls nest. */
    function begin() {
        if (depth++ > 0) return;
        base = draft.value;
        pushed = false;
    }

    /** Ends the step `begin` started; it leaves no entry when the draft is back where it began. */
    function end() {
        if (depth === 0 || --depth > 0) return;
        const current = draft.value;
        if (pushed && base && current && documentText(base) === documentText(current)) {
            past.pop();
            sync();
        }
        base = null;
        pushed = false;
    }

    /** Runs `change`, whose updates all make one step. */
    function group(change: () => void) {
        begin();
        try {
            change();
        } finally {
            end();
        }
    }

    function endAll() {
        while (depth > 0) end();
    }

    /** Steps back; false when there is nothing to undo. */
    function undo(): boolean {
        endAll();
        const previous = past.pop();
        if (!previous || !draft.value) return false;
        future.push(draft.value);
        draft.value = previous;
        sync();
        return true;
    }

    /** Steps forward again; false when there is nothing to redo. */
    function redo(): boolean {
        endAll();
        const next = future.pop();
        if (!next || !draft.value) return false;
        past.push(draft.value);
        draft.value = next;
        sync();
        return true;
    }

    /** Forgets every step (a world was opened or closed, or another tab's save was taken over). */
    function clear() {
        past = [];
        future = [];
        depth = 0;
        base = null;
        pushed = false;
        sync();
    }

    return { undoCount, redoCount, record, begin, end, group, undo, redo, clear };
}
