// Moving a row of a drag-to-reorder list from the keyboard: Alt with an arrow key moves it one place.

/** The keys of a keydown that matter here. */
export interface ReorderKey {
    key: string;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
}

/**
 * Which way a keydown moves a row: -1 (one place earlier), 1 (one place later), or 0 when it isn't a move. Alt+Up or
 * Alt+Left move earlier, Alt+Down or Alt+Right later, whichever way the list runs; any other modifier cancels it.
 */
export function reorderStep(event: ReorderKey): -1 | 0 | 1 {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return 0;
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') return -1;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') return 1;
    return 0;
}

/** Where a row at `from` of `total` lands after a move by `step`, or null when it can't move (at an end). */
export function reorderTarget(from: number, step: number, total: number): number | null {
    if (from < 0 || from >= total || step === 0) return null;
    const to = from + step;
    return to < 0 || to >= total ? null : to;
}

/** Elements that take focus from Tab inside a row. */
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** The focusable elements of `row` that belong to it, not to rows nested in it (`rowSelector` names rows). */
export function ownFocusables(row: HTMLElement, rowSelector: string): HTMLElement[] {
    return [...row.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.closest(rowSelector) === row);
}

/** Where focus is in `row`: -1 for the row itself, else its place among `ownFocusables`, or null when outside it. */
export function focusSlot(row: HTMLElement, rowSelector: string, focused: Element | null): number | null {
    if (!focused) return null;
    if (focused === row) return -1;
    const index = ownFocusables(row, rowSelector).indexOf(focused as HTMLElement);
    return index >= 0 ? index : null;
}

/** Puts focus back at `slot` (from `focusSlot`) in `row`. */
export function restoreFocus(row: HTMLElement, rowSelector: string, slot: number) {
    const target = slot < 0 ? row : ownFocusables(row, rowSelector)[slot];
    target?.focus();
}
