import { MAX_FRAME_DEPTH } from '@/blocks/frame';
import type { BlockPlace, ListSpot } from './frame-draft';

/** The drag group the designer canvas's block lists share: the page's own list and every frame's. */
export const CANVAS_GROUP = 'canvas-blocks';

/** The attribute a frame's block list carries on the canvas, holding the frame's place (`2`, `2.0`). */
export const FRAME_LIST_ATTRIBUTE = 'data-frame-list';

/** The attribute a frame's row carries on the canvas: how many levels of frames it holds, itself included. */
export const FRAME_HEIGHT_ATTRIBUTE = 'data-frame-height';

/** A place written as indexes joined by dots, as the canvas's attributes hold it. */
export function placeKey(place: readonly number[]): string {
    return place.join('.');
}

/** Which list a canvas block list is: a frame's (its place), or the page's own (`[]`). */
export function listFrame(list: HTMLElement): BlockPlace {
    const value = list.getAttribute(FRAME_LIST_ATTRIBUTE);
    return value === null || !/^\d+(\.\d+)*$/.test(value) ? [] : value.split('.').map(Number);
}

/**
 * Whether a dragged row may be dropped into the frame list at `list`: a frame of the canvas, or the palette's frame
 * tile, only while it would not nest past `MAX_FRAME_DEPTH`.
 */
export function rowFits(row: HTMLElement, list: readonly number[]): boolean {
    const height =
        row.getAttribute('data-add-block') === 'frame' ? 1 : Number(row.getAttribute(FRAME_HEIGHT_ATTRIBUTE));
    return list.length + (Number.isFinite(height) ? height : 0) <= MAX_FRAME_DEPTH;
}

/**
 * A drop handler for a row that landed in another canvas list: it reads which lists they are and hands the move to
 * `transfer` as list spots.
 */
export function canvasTransfer(transfer: (from: ListSpot, to: ListSpot) => void) {
    return (fromList: HTMLElement, from: number, toList: HTMLElement, to: number) =>
        transfer({ list: listFrame(fromList), index: from }, { list: listFrame(toList), index: to });
}
