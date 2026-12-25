import { SHEET_GRID } from '@/schema/sheet';
import { clampCells, type Cells } from './sheet-box-edit';

/** Where a drag takes hold: the box itself (move), or one of its edges or corners (resize). */
export type DragHandle = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export const RESIZE_HANDLES: DragHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

/** Cells between the dots of the canvas, which a drag snaps to unless Alt is held: 40 dots along each side of a page. */
export const SNAP_CELLS = 5;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/**
 * An edge at `from` moved by `delta` cells, onto a multiple of `step`. Until it has gone half a step it stays exactly
 * where it is, so a box off the grid doesn't jump sideways when it is dragged straight down.
 */
function snapped(from: number, delta: number, step: number): number {
    return Math.abs(delta) * 2 < step ? from : Math.round((from + delta) / step) * step;
}

/**
 * The rectangle a drag makes, in whole cells: `start` moved or resized by a pointer movement of (`dx`, `dy`) cells
 * (fractions allowed). The dragged edges (the left and top ones for a move) snap to multiples of `step` cells and the
 * box stays on the page. A resize stops at the page's edge or one step from the opposite edge, which never moves (a
 * box already smaller than a step keeps its size as the smallest).
 */
export function dragCells(start: Cells, handle: DragHandle, dx: number, dy: number, step = 1): Cells {
    const from = clampCells(start);
    if (handle === 'move') {
        return {
            ...from,
            x: clamp(snapped(from.x, dx, step), 0, SHEET_GRID - from.w),
            y: clamp(snapped(from.y, dy, step), 0, SHEET_GRID - from.h)
        };
    }
    const minW = Math.min(step, from.w);
    const minH = Math.min(step, from.h);
    let left = from.x;
    let right = from.x + from.w;
    let top = from.y;
    let bottom = from.y + from.h;
    if (handle.includes('w')) left = clamp(snapped(left, dx, step), 0, right - minW);
    if (handle.includes('e')) right = clamp(snapped(right, dx, step), left + minW, SHEET_GRID);
    if (handle.includes('n')) top = clamp(snapped(top, dy, step), 0, bottom - minH);
    if (handle.includes('s')) bottom = clamp(snapped(bottom, dy, step), top + minH, SHEET_GRID);
    return { x: left, y: top, w: right - left, h: bottom - top };
}

/**
 * What an arrow key does to a box: moves it one cell, or with Shift resizes it one cell (right and down grow, left
 * and up shrink from the right and bottom edge). Null for any other key.
 */
export function keyCells(start: Cells, key: string, shift: boolean): Cells | null {
    const step: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1]
    };
    const delta = step[key];
    if (!delta) return null;
    const [dx, dy] = delta;
    if (!shift) return dragCells(start, 'move', dx, dy);
    return dragCells(start, dx ? 'e' : 's', dx, dy);
}

export const sameCells = (a: Cells, b: Cells) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
