import { SHEET_GRID } from '@/schema/sheet';
import { describe, expect, it } from 'vitest';
import { dragCells, keyCells, RESIZE_HANDLES, SNAP_CELLS } from './sheet-box-drag';

const start = { x: 50, y: 60, w: 40, h: 20 };

describe('dragCells', () => {
    it('moves and snaps to whole cells', () => {
        expect(dragCells(start, 'move', 10.4, -5.6)).toEqual({ x: 60, y: 54, w: 40, h: 20 });
    });

    it('keeps a moved box on the page', () => {
        expect(dragCells(start, 'move', -999, -999)).toEqual({ x: 0, y: 0, w: 40, h: 20 });
        expect(dragCells(start, 'move', 999, 999)).toEqual({ x: SHEET_GRID - 40, y: SHEET_GRID - 20, w: 40, h: 20 });
    });

    it.each([
        ['e', { x: 50, y: 60, w: 50, h: 20 }],
        ['w', { x: 60, y: 60, w: 30, h: 20 }],
        ['s', { x: 50, y: 60, w: 40, h: 30 }],
        ['n', { x: 50, y: 70, w: 40, h: 10 }],
        ['se', { x: 50, y: 60, w: 50, h: 30 }],
        ['nw', { x: 60, y: 70, w: 30, h: 10 }],
        ['ne', { x: 50, y: 70, w: 50, h: 10 }],
        ['sw', { x: 60, y: 60, w: 30, h: 30 }]
    ] as const)('resizes from %s and leaves the opposite edge or corner', (handle, expected) => {
        expect(dragCells(start, handle, 10, 10)).toEqual(expected);
    });

    it('snaps a resize to the grid', () => {
        expect(dragCells(start, 'e', 3.4, 0)).toEqual({ ...start, w: 43 });
        expect(dragCells(start, 'e', 3.6, 0)).toEqual({ ...start, w: 44 });
    });

    it('never makes a box smaller than one cell and never moves the opposite edge', () => {
        for (const handle of RESIZE_HANDLES) {
            const small = dragCells(
                start,
                handle,
                handle.includes('w') ? 999 : -999,
                handle.includes('n') ? 999 : -999
            );
            expect(small.w).toBeGreaterThanOrEqual(1);
            expect(small.h).toBeGreaterThanOrEqual(1);
        }
        expect(dragCells(start, 'w', 999, 0)).toEqual({ x: 89, y: 60, w: 1, h: 20 });
        expect(dragCells(start, 'e', -999, 0)).toEqual({ x: 50, y: 60, w: 1, h: 20 });
        expect(dragCells(start, 'n', 0, 999)).toEqual({ x: 50, y: 79, w: 40, h: 1 });
        expect(dragCells(start, 's', 0, -999)).toEqual({ x: 50, y: 60, w: 40, h: 1 });
    });

    it('stops a resize at the page edge without sliding the box', () => {
        expect(dragCells(start, 'e', 999, 0)).toEqual({ x: 50, y: 60, w: 150, h: 20 });
        expect(dragCells(start, 'w', -999, 0)).toEqual({ x: 0, y: 60, w: 90, h: 20 });
        expect(dragCells(start, 'n', 0, -999)).toEqual({ x: 50, y: 0, w: 40, h: 80 });
        expect(dragCells(start, 's', 0, 999)).toEqual({ x: 50, y: 60, w: 40, h: 140 });
        expect(dragCells(start, 'se', 999, 999)).toEqual({ x: 50, y: 60, w: 150, h: 140 });
        expect(dragCells(start, 'nw', -999, -999)).toEqual({ x: 0, y: 0, w: 90, h: 80 });
    });

    it('holds a start rectangle that is off the page first', () => {
        expect(dragCells({ x: 190, y: 0, w: 40, h: 1 }, 'move', 0, 0)).toEqual({ x: 160, y: 0, w: 40, h: 1 });
    });
});

describe('dragCells from dot to dot', () => {
    const off = { x: 33, y: 6, w: 64, h: 16 };
    const drag = (from: typeof off, handle: Parameters<typeof dragCells>[1], dx: number, dy: number) =>
        dragCells(from, handle, dx, dy, SNAP_CELLS);

    it('snaps a move to the dots and keeps the size', () => {
        expect(drag(start, 'move', 7, -8)).toEqual({ x: 55, y: 50, w: 40, h: 20 });
        expect(drag(off, 'move', 4, 4)).toEqual({ x: 35, y: 10, w: 64, h: 16 });
    });

    it('leaves a side off the dots alone until it has gone half a step', () => {
        expect(drag(off, 'move', 20, 2.4)).toEqual({ ...off, x: 55 });
        expect(drag(off, 'move', 0, 0)).toEqual(off);
    });

    it('snaps only the dragged edges of a resize', () => {
        expect(drag(off, 'e', 4, 0)).toEqual({ ...off, w: 67 });
        expect(drag(off, 'nw', -5, 3)).toEqual({ x: 30, y: 10, w: 67, h: 12 });
    });

    it('stops one step from the opposite edge, or at the size of a box already smaller', () => {
        expect(drag(start, 'w', 999, 0)).toEqual({ x: 85, y: 60, w: 5, h: 20 });
        expect(drag({ x: 50, y: 50, w: 2, h: 2 }, 'se', -999, -999)).toEqual({ x: 50, y: 50, w: 2, h: 2 });
    });

    it('goes all the way to the page edge', () => {
        expect(drag(off, 'move', 999, 999)).toEqual({ x: 136, y: 184, w: 64, h: 16 });
    });
});

describe('keyCells', () => {
    it('moves one cell with the arrows', () => {
        expect(keyCells(start, 'ArrowLeft', false)).toEqual({ ...start, x: 49 });
        expect(keyCells(start, 'ArrowRight', false)).toEqual({ ...start, x: 51 });
        expect(keyCells(start, 'ArrowUp', false)).toEqual({ ...start, y: 59 });
        expect(keyCells(start, 'ArrowDown', false)).toEqual({ ...start, y: 61 });
    });

    it('resizes from the right and bottom edge with Shift', () => {
        expect(keyCells(start, 'ArrowRight', true)).toEqual({ ...start, w: 41 });
        expect(keyCells(start, 'ArrowLeft', true)).toEqual({ ...start, w: 39 });
        expect(keyCells(start, 'ArrowDown', true)).toEqual({ ...start, h: 21 });
        expect(keyCells(start, 'ArrowUp', true)).toEqual({ ...start, h: 19 });
    });

    it('stays within the bounds', () => {
        expect(keyCells({ x: 0, y: 0, w: 1, h: 1 }, 'ArrowLeft', false)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
        expect(keyCells({ x: 0, y: 0, w: 1, h: 1 }, 'ArrowLeft', true)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
        const full = { x: 100, y: 100, w: 100, h: 100 };
        expect(keyCells(full, 'ArrowRight', true)).toEqual(full);
        expect(keyCells(full, 'ArrowDown', false)).toEqual(full);
    });

    it('ignores other keys', () => {
        expect(keyCells(start, 'a', false)).toBeNull();
        expect(keyCells(start, 'Enter', true)).toBeNull();
    });
});
