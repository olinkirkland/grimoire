import type { ListSpot } from './frame-draft';

/** The drag group the designer canvas's block lists share: the page's own list and every frame's. */
export const CANVAS_GROUP = 'canvas-blocks';

/** The attribute a frame's block list carries on the canvas, holding the frame's place in the page's blocks. */
export const FRAME_LIST_ATTRIBUTE = 'data-frame-list';

/** Which list a canvas block list is: a frame's (its place), or the page's own (null). */
export function listFrame(list: HTMLElement): number | null {
    const value = list.getAttribute(FRAME_LIST_ATTRIBUTE);
    return value === null || !/^\d+$/.test(value) ? null : Number(value);
}

/**
 * A drop handler for a row that landed in another canvas list: it reads which lists they are and hands the move to
 * `transfer` as list spots.
 */
export function canvasTransfer(transfer: (from: ListSpot, to: ListSpot) => void) {
    return (fromList: HTMLElement, from: number, toList: HTMLElement, to: number) =>
        transfer({ frame: listFrame(fromList), index: from }, { frame: listFrame(toList), index: to });
}
