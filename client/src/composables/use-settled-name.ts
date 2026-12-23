import { onBeforeUnmount } from 'vue';

const key = (name: string) => name.trim().toLowerCase();

/**
 * Runs `settle` once a name has been typed: when its field loses focus, or goes away while still focused. It doesn't
 * run when the name is what it was before typing (any case, spaces around it ignored), so a field that was only
 * visited never renumbers its name. Call `typing` before each write and `done` on blur.
 */
export function useSettledName(name: () => string, settle: () => void) {
    let before: string | null = null;

    function typing() {
        before ??= name();
    }

    function done() {
        const changed = before !== null && key(before) !== key(name());
        before = null;
        if (changed) settle();
    }

    onBeforeUnmount(done);

    return { typing, done };
}
