// Pure helpers of ui/SelectInput: the entries its listbox shows, keyboard moves, type-to-jump and placement.

export interface ListboxEntry {
    value: string;
    label: string;
}

/**
 * The listbox's entries: "(none)" first when the field is optional (or nothing is chosen yet), then a stored value
 * that isn't one of the options (marked, so the form doesn't hide it), then the options.
 */
export function listboxEntries(
    options: readonly ListboxEntry[],
    current: string,
    optional: boolean,
    noneLabel: string,
    unknownLabel: (value: string) => string
): ListboxEntry[] {
    const entries: ListboxEntry[] = [];
    if (optional || current === '') entries.push({ value: '', label: noneLabel });
    if (current !== '' && !options.some((option) => option.value === current)) {
        entries.push({ value: current, label: unknownLabel(current) });
    }
    return [...entries, ...options];
}

/** The highlight after a navigation key (ArrowUp/Down, Home, End, PageUp/Down), clamped to the list; else null. */
export function stepIndex(index: number, key: string, count: number): number | null {
    if (count === 0) return null;
    const last = count - 1;
    const clamp = (value: number) => Math.min(Math.max(value, 0), last);
    switch (key) {
        case 'ArrowDown':
            return index < 0 ? 0 : clamp(index + 1);
        case 'ArrowUp':
            return index < 0 ? last : clamp(index - 1);
        case 'Home':
            return 0;
        case 'End':
            return last;
        case 'PageDown':
            return clamp(index + 10);
        case 'PageUp':
            return clamp(index - 10);
        default:
            return null;
    }
}

/**
 * The entry that typed text jumps to, or -1. A query of one repeated letter ("bbb") cycles through the entries
 * starting with that letter after `from`; a longer query matches from `from` itself, so typing on refines it.
 */
export function typeaheadIndex(entries: readonly ListboxEntry[], query: string, from: number): number {
    const text = query.toLowerCase();
    if (!text || !entries.length) return -1;
    const repeated = [...text].every((char) => char === text[0]);
    const needle = repeated ? text[0] : text;
    const start = repeated ? from + 1 : Math.max(from, 0);
    for (let offset = 0; offset < entries.length; offset++) {
        const index = (start + offset) % entries.length;
        if (entries[index].label.toLowerCase().startsWith(needle)) return index;
    }
    return -1;
}

/** Whether a key is a printable character that should feed type-to-jump. */
export function isTypeaheadKey(event: KeyboardEvent): boolean {
    return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

/** Gap in px between the trigger and the listbox. */
export const LISTBOX_GAP = 4;
/** Keeps the listbox this far from the viewport's edges. */
export const LISTBOX_MARGIN = 8;

export interface ListboxPosition {
    left: number;
    width: number;
    top?: number;
    bottom?: number;
}

/** Fixed coordinates under the trigger, or above it when the listbox doesn't fit below and there's more room above. */
export function placeListbox(
    trigger: { top: number; bottom: number; left: number; width: number },
    height: number,
    viewport: { width: number; height: number }
): ListboxPosition {
    const roomBelow = viewport.height - trigger.bottom - LISTBOX_GAP;
    const roomAbove = trigger.top - LISTBOX_GAP;
    const width = Math.min(trigger.width, viewport.width - 2 * LISTBOX_MARGIN);
    const left = Math.max(LISTBOX_MARGIN, Math.min(trigger.left, viewport.width - LISTBOX_MARGIN - width));
    if (roomBelow >= height || roomBelow >= roomAbove) return { left, width, top: trigger.bottom + LISTBOX_GAP };
    return { left, width, bottom: viewport.height - trigger.top + LISTBOX_GAP };
}
