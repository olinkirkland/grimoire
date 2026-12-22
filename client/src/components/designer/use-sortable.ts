import Sortable, { type SortableEvent } from 'sortablejs';
import { onBeforeUnmount, watch, type Ref } from 'vue';
import { handleReorderKey } from './sortable-keys';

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
    /**
     * Lets rows move between the lists that share this group's `name` (a block into or out of a frame). `accepts`
     * says whether a row may be dropped into this list.
     */
    group?: { name: string; accepts?: (row: HTMLElement) => boolean };
    /** Called once a row is dropped into another list of the group: the two lists and its place in each. */
    onTransfer?: Transfer;
    /** Whether rows reorder within this list (default true); off for a list rows are only dragged out of. */
    sort?: boolean;
    /**
     * The selector of the rows of the lists rows are dropped into, when they differ from this list's (palette tiles
     * dropped among canvas blocks); a transfer's target place counts those.
     */
    targetRow?: string;
    /**
     * Draws the dragged row as the drop spot, whatever its own outline (see `markDropSpot`). With `'away'`, only
     * while it is in another list: in its own it is hidden, so the list shows just its translucent copy (palette
     * tiles, which are only dropped elsewhere).
     */
    dropSpot?: boolean | 'away';
    /**
     * Moves the row itself in the list (chips): no translucent copy is left behind and the copy that follows the
     * pointer is invisible, so only the row slides to where it will land, the others making room.
     */
    inline?: boolean;
}

/** A row moved from one list to another: the lists, and its place among the rows that move in each. */
export type Transfer = (fromList: HTMLElement, from: number, toList: HTMLElement, to: number) => void;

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
 * changes, and reports the move among the rows that move, when there was one: a reorder within the list, or a
 * transfer when the row landed in another list.
 */
export function finishDrop(
    event: SortableEvent,
    onReorder: (from: number, to: number) => void,
    onTransfer?: Transfer,
    targetRow?: string
) {
    const { item, from, to, oldIndex, oldDraggableIndex } = event;
    const transferred = !!to && to !== from && item.parentElement === to;
    // SortableJS counts the target's rows with this list's selector; rows of another kind are counted here.
    const newDraggableIndex = transferred && targetRow ? rowsBefore(item, targetRow) : event.newDraggableIndex;
    if (oldIndex !== undefined && item.parentElement) {
        item.parentElement.removeChild(item);
        from.insertBefore(item, from.children[oldIndex] ?? null);
    }
    if (oldDraggableIndex === undefined || newDraggableIndex === undefined) return;
    if (to && to !== from) onTransfer?.(from, oldDraggableIndex, to, newDraggableIndex);
    else if (oldDraggableIndex !== newDraggableIndex) onReorder(oldDraggableIndex, newDraggableIndex);
}

/** How many rows matching `selector` come before `item` in its list. */
export function rowsBefore(item: HTMLElement, selector: string): number {
    let count = 0;
    for (let sibling = item.previousElementSibling; sibling; sibling = sibling.previousElementSibling)
        if (sibling.matches(selector)) count++;
    return count;
}

/** The attribute on a row while it is drawn as the drop spot; its children are hidden and it pulses by it. */
export const DROP_SPOT_ATTRIBUTE = 'data-drop-spot';

/** The drop spot's look, set inline with `!important` so no outline of the row (scoped, hovered, selected) shows. */
const DROP_SPOT_STYLE: Record<string, string> = {
    height: '2rem',
    'min-height': '2rem',
    padding: '0',
    'border-top-style': 'none',
    'border-right-style': 'none',
    'border-bottom-style': 'none',
    'border-left-style': 'none',
    'border-radius': '0.25rem',
    outline: 'none',
    'background-image': 'none',
    'background-color': 'var(--primary)',
    'box-shadow': 'none'
};

/**
 * Draws a dragged row as the drop spot: a solid tile in the theme color, as wide as the list, with no border
 * (a canvas block's own dashed outline, at no height, showed as two dashed lines on top of each other).
 */
export function markDropSpot(item: HTMLElement) {
    item.setAttribute(DROP_SPOT_ATTRIBUTE, '');
    for (const [property, value] of Object.entries(DROP_SPOT_STYLE))
        item.style.setProperty(property, value, 'important');
}

/** Gives a row its own look back after a drag. */
export function clearDropSpot(item: HTMLElement) {
    item.removeAttribute(DROP_SPOT_ATTRIBUTE);
    for (const property of Object.keys(DROP_SPOT_STYLE)) item.style.removeProperty(property);
}

/**
 * Keeps a row dragged out of `home` drawn right: hidden while it is still in `home` (its translucent copy stands in
 * for it there), the drop spot once it is in another list.
 */
export function syncAwaySpot(item: HTMLElement, home: HTMLElement) {
    if (item.parentElement === home) {
        clearDropSpot(item);
        item.style.setProperty('display', 'none', 'important');
    } else {
        item.style.removeProperty('display');
        markDropSpot(item);
    }
}

/**
 * Follows a row dragged out of `home` (see `syncAwaySpot`) until the returned stop is called. SortableJS sends no
 * event when a row goes back to a list it can't reorder, so the list's children are watched instead.
 */
export function followAwaySpot(item: HTMLElement, home: HTMLElement): () => void {
    syncAwaySpot(item, home);
    const observer = new MutationObserver(() => syncAwaySpot(item, home));
    observer.observe(home, { childList: true });
    return () => {
        observer.disconnect();
        item.style.removeProperty('display');
        clearDropSpot(item);
    };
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

/** What the tile looked like when picked up: its box and the look the ghost copies. */
export interface TileLook {
    width: number;
    height: number;
    backgroundColor: string;
    border: string;
    borderRadius: string;
}

/** Reads a tile's bounding box and look (before dragging changes its classes). */
export function readTileLook(item: HTMLElement): TileLook {
    const { width, height } = item.getBoundingClientRect();
    const style = getComputedStyle(item);
    return {
        width,
        height,
        backgroundColor: style.backgroundColor,
        border: style.border,
        borderRadius: style.borderRadius
    };
}

/** Locks the dragged ghost to the tile's box and keeps its background (page color when the tile has none) and border. */
export function matchGhostLook(ghost: HTMLElement, look: TileLook) {
    const transparent = !look.backgroundColor || look.backgroundColor === 'rgba(0, 0, 0, 0)';
    ghost.classList.remove(SORTABLE_CLASSES.ghostClass);
    ghost.style.boxSizing = 'border-box';
    ghost.style.width = `${look.width}px`;
    ghost.style.height = `${look.height}px`;
    ghost.style.minHeight = `${look.height}px`;
    ghost.style.margin = '0';
    ghost.style.backgroundColor = transparent ? 'var(--background)' : look.backgroundColor;
    ghost.style.border = look.border;
    ghost.style.borderRadius = look.borderRadius;
}

/** A SortableJS group: rows leave freely and come in when `accepts` lets them. */
function sortableGroup(group: NonNullable<SortableListOptions['group']>): Sortable.GroupOptions {
    const accepts = group.accepts;
    return {
        name: group.name,
        pull: true,
        put: accepts ? (_to, _from, row) => accepts(row) : true
    };
}

/**
 * Lets the rows of `list` be reordered by dragging (SortableJS): a translucent copy stays where the row was, a
 * drop spot shows where it will land, and the other rows slide aside (no slide for reduced motion). Alt+arrow
 * keys on a row's grip move it too (see `handleReorderKey`).
 */
export function useSortableList(list: Ref<HTMLElement | null>, options: SortableListOptions) {
    let sortable: Sortable | null = null;
    let origin: HTMLElement | null = null;
    let look: TileLook | null = null;
    let stopFollowing: (() => void) | null = null;
    let keyTarget: HTMLElement | null = null;

    function onKeydown(event: KeyboardEvent) {
        if (!keyTarget || options.disabled?.() || options.sort === false) return;
        handleReorderKey(event, keyTarget, options);
    }

    function destroy() {
        keyTarget?.removeEventListener('keydown', onKeydown);
        keyTarget = null;
        origin?.remove();
        origin = null;
        stopFollowing?.();
        stopFollowing = null;
        sortable?.destroy();
        sortable = null;
    }

    watch(
        list,
        (element) => {
            destroy();
            if (!element) return;
            keyTarget = element;
            element.addEventListener('keydown', onKeydown);
            sortable = Sortable.create(element, {
                ...SORTABLE_CLASSES,
                draggable: `[${options.rowAttribute}]`,
                ...(options.group ? { group: sortableGroup(options.group) } : {}),
                handle: options.handle,
                disabled: options.disabled?.() ?? false,
                sort: options.sort ?? true,
                animation: prefersReducedMotion() ? 0 : 180,
                forceFallback: true,
                // A press that barely moves stays a click (selecting a block), not a drag.
                fallbackTolerance: 5,
                fallbackOnBody: true,
                onChoose(event) {
                    look = readTileLook(event.item);
                },
                onStart(event) {
                    if (options.inline) {
                        Sortable.ghost?.style.setProperty('opacity', '0');
                        return;
                    }
                    if (look && Sortable.ghost) matchGhostLook(Sortable.ghost, look);
                    origin = originCopy(event.item, options.rowAttribute);
                    event.item.after(origin);
                    if (options.dropSpot === 'away') stopFollowing = followAwaySpot(event.item, event.from);
                    else if (options.dropSpot) markDropSpot(event.item);
                },
                onEnd(event) {
                    origin?.remove();
                    origin = null;
                    stopFollowing?.();
                    stopFollowing = null;
                    if (options.dropSpot) clearDropSpot(event.item);
                    finishDrop(event, options.onReorder, options.onTransfer, options.targetRow);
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
