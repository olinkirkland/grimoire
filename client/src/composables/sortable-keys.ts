import i18n from '@/i18n/locale';
import { announce } from '@/utils/announcer';
import { focusSlot, reorderStep, reorderTarget, restoreFocus } from '@/utils/keyboard-reorder';
import { nextTick } from 'vue';
import type { SortableListOptions } from './sortable-options';

// The keyboard side of `use-sortable`: Alt+arrow keys on a row's grip move it one place in its list.

/** The rows of `list` that move (its own children carrying `rowAttribute`), in order. */
export function sortableRows(list: HTMLElement, rowAttribute: string): HTMLElement[] {
    return [...list.children].filter((child): child is HTMLElement => child.hasAttribute(rowAttribute));
}

/**
 * Handles Alt+arrow keys pressed on a row of `list` (on its grip when the list has a `handle`, anywhere in the row
 * when it hasn't): moves the row one place by `onReorder`, as a drop would, then puts focus back on the same control
 * of the moved row once the list has redrawn, and announces its new place. Nothing moves at the ends. Returns
 * whether the key was a move key for this list (and so was handled).
 */
export function handleReorderKey(
    event: KeyboardEvent,
    list: HTMLElement,
    options: Pick<SortableListOptions, 'rowAttribute' | 'handle' | 'onReorder'>
): boolean {
    const step = reorderStep(event);
    const target = event.target;
    if (!step || !(target instanceof HTMLElement)) return false;
    const rowSelector = `[${options.rowAttribute}]`;
    const row = target.closest<HTMLElement>(rowSelector);
    // A row of a list nested in this one (a block in a frame) is that list's to move.
    if (!row || row.parentElement !== list) return false;
    if (options.handle && target.closest(options.handle) !== target) return false;
    event.preventDefault();
    event.stopPropagation();
    const rows = sortableRows(list, options.rowAttribute);
    const from = rows.indexOf(row);
    const to = reorderTarget(from, step, rows.length);
    if (to === null) return true;
    const slot = focusSlot(row, rowSelector, target) ?? -1;
    options.onReorder(from, to);
    void nextTick(() => {
        const moved = sortableRows(list, options.rowAttribute)[to];
        if (moved) restoreFocus(moved, rowSelector, slot);
        announce(i18n.global.t('Sortable.moved', { position: to + 1, total: rows.length }));
    });
    return true;
}
