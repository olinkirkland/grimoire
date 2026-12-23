/** The items without the one at `index`; all of them when there is none there. Always a new list. */
export function removeAt<T>(items: readonly T[], index: number): T[] {
    return items.filter((_item, i) => i !== index);
}

/**
 * The items with the one at `from` moved to `to` (its place after the move); the same order when either place is
 * out of range. Always a new list.
 */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
    const next = [...items];
    if (from < 0 || from >= next.length || to < 0 || to >= next.length) return next;
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
}

/** `index` held to the places of a list of `length` items. */
export function clampIndex(index: number, length: number): number {
    return Math.max(0, Math.min(length - 1, index));
}
