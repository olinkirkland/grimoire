import Sortable, { type SortableEvent } from 'sortablejs';
import { onBeforeUnmount, watch, type Ref } from 'vue';

/** How a list of the designer reorders by dragging. */
export interface SortableListOptions {
    /** The attribute every row that moves carries (e.g. `data-canvas-block`); other children stay put. */
    rowAttribute: string;
    /** Where a row is grabbed (a selector inside it); the whole row when left out. */
    handle?: string;
    /** Turns dragging off while it returns true. */
    disabled?: () => boolean;
    /** Called once a row is dropped somewhere else: its place before and after, among the rows that move. */
    onReorder: (from: number, to: number) => void;
}

/** The classes SortableJS puts on rows, styled in `assets/scss/sortable.scss`. */
export const SORTABLE_CLASSES = {
    ghostClass: 'sortable-drop',
    chosenClass: 'sortable-chosen',
    dragClass: 'sortable-drag',
    fallbackClass: 'sortable-fallback'
} as const;

/** The class of the translucent copy left where the dragged row was. */
export const ORIGIN_CLASS = 'sortable-origin';

export function prefersReducedMotion(): boolean {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Ends a drop: puts the dragged row back where it was, so Vue (which owns the list) moves it when the world
 * changes, and reports the move among the rows that move, when there was one.
 */
export function finishDrop(event: SortableEvent, onReorder: (from: number, to: number) => void) {
    const { item, from, oldIndex, oldDraggableIndex, newDraggableIndex } = event;
    if (oldIndex !== undefined && item.parentElement) {
        item.parentElement.removeChild(item);
        from.insertBefore(item, from.children[oldIndex] ?? null);
    }
    if (oldDraggableIndex === undefined || newDraggableIndex === undefined) return;
    if (oldDraggableIndex !== newDraggableIndex) onReorder(oldDraggableIndex, newDraggableIndex);
}

/** A copy of a row to leave where it was while it is dragged: translucent, inert, not a row that moves. */
export function originCopy(item: HTMLElement, rowAttribute: string): HTMLElement {
    const copy = item.cloneNode(true) as HTMLElement;
    copy.removeAttribute(rowAttribute);
    copy.classList.remove(...Object.values(SORTABLE_CLASSES));
    copy.classList.add(ORIGIN_CLASS);
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    return copy;
}

/**
 * Lets the rows of `list` be reordered by dragging (SortableJS): a translucent copy stays where the row was, a
 * dashed drop line shows where it will land, and the other rows slide aside (no slide for reduced motion).
 */
export function useSortableList(list: Ref<HTMLElement | null>, options: SortableListOptions) {
    let sortable: Sortable | null = null;
    let origin: HTMLElement | null = null;

    function destroy() {
        origin?.remove();
        origin = null;
        sortable?.destroy();
        sortable = null;
    }

    watch(
        list,
        (element) => {
            destroy();
            if (!element) return;
            sortable = Sortable.create(element, {
                ...SORTABLE_CLASSES,
                draggable: `[${options.rowAttribute}]`,
                handle: options.handle,
                disabled: options.disabled?.() ?? false,
                animation: prefersReducedMotion() ? 0 : 180,
                forceFallback: true,
                // A press that barely moves stays a click (selecting a block), not a drag.
                fallbackTolerance: 5,
                fallbackOnBody: true,
                onStart(event) {
                    origin = originCopy(event.item, options.rowAttribute);
                    event.item.after(origin);
                },
                onEnd(event) {
                    origin?.remove();
                    origin = null;
                    finishDrop(event, options.onReorder);
                }
            });
        },
        { immediate: true, flush: 'post' }
    );

    if (options.disabled) {
        const disabled = options.disabled;
        watch(disabled, (value) => sortable?.option('disabled', value));
    }

    onBeforeUnmount(destroy);
}
