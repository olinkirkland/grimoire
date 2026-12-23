import { SHEET_GRID } from '@/schema/sheet';
import { clampCells, type Cells } from './sheet-box-edit';

/** Where a drag takes hold: the box itself (move), or one of its edges or corners (resize). */
export type DragHandle = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export const RESIZE_HANDLES: DragHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/**
 * The rectangle a drag makes, in whole cells: `start` moved or resized by a pointer movement of (`dx`, `dy`) cells
 * (fractions allowed). Everything snaps to the grid and the box stays on the page. A resize moves only the dragged
 * edges, and stops them at the page's edge or one cell from the opposite edge, which never moves.
 */
export function dragCells(start: Cells, handle: DragHandle, dx: number, dy: number): Cells {
    const from = clampCells(start);
    if (handle === 'move') {
        return {
            ...from,
            x: clamp(Math.round(from.x + dx), 0, SHEET_GRID - from.w),
            y: clamp(Math.round(from.y + dy), 0, SHEET_GRID - from.h)
        };
    }
    let left = from.x;
    let right = from.x + from.w;
    let top = from.y;
    let bottom = from.y + from.h;
    if (handle.includes('w')) left = clamp(Math.round(left + dx), 0, right - 1);
    if (handle.includes('e')) right = clamp(Math.round(right + dx), left + 1, SHEET_GRID);
    if (handle.includes('n')) top = clamp(Math.round(top + dy), 0, bottom - 1);
    if (handle.includes('s')) bottom = clamp(Math.round(bottom + dy), top + 1, SHEET_GRID);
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
