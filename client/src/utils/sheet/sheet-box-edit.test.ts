import { sheetBoxSchema } from '@/schema/sheet';
import { describe, expect, it } from 'vitest';
import {
    appendBox,
    clampCells,
    duplicateBox,
    moveBox,
    readCells,
    removeBox,
    replaceBox,
    setBoxCell,
    setBoxCells,
    setContentField,
    setContentFields,
    setRect
} from './sheet-box-edit';
import { rawPageBoxes } from './sheet-draft';
import type { WorldDocument } from '@/utils/world/world-library';

const box = (extra: Record<string, unknown> = {}) => ({
    x: 0.1,
    y: 0.1,
    w: 0.5,
    h: 0.25,
    style: 'outlined',
    content: { kind: 'write-in' },
    ...extra
});
const doc = (boxes: unknown[]) =>
    ({ id: 'a', name: 'A', sheet: { pages: [{ orientation: 'portrait', boxes }] } }) as unknown as WorldDocument;
const boxesOf = (document: WorldDocument) => rawPageBoxes(document, 0) as Record<string, unknown>[];

describe('grid cells', () => {
    it('reads cells and holds a rectangle on the page', () => {
        expect(readCells(box())).toEqual({ x: 20, y: 20, w: 100, h: 50 });
        expect(readCells('oops')).toEqual({ x: 0, y: 0, w: 1, h: 1 });
        expect(clampCells({ x: 190, y: -4, w: 50, h: 300 })).toEqual({ x: 150, y: 0, w: 50, h: 200 });
        expect(clampCells({ x: 1.4, y: 2.6, w: 0, h: 5.5 })).toEqual({ x: 1, y: 3, w: 1, h: 6 });
    });

    it('writes exact fractions that pass the schema', () => {
        for (const cells of [1, 7, 33, 99, 100]) {
            const next = setBoxCell(box(), 'x', cells) as { x: number };
            expect(next.x).toBe(cells / 200);
            expect(sheetBoxSchema.safeParse(next).success).toBe(true);
        }
    });

    it('holds one number next to the others', () => {
        expect(setBoxCell(box(), 'x', 60)).toMatchObject({ x: 0.3 });
        expect((setBoxCell(box(), 'x', 400) as { x: number }).x).toBe(0.5);
        expect((setBoxCell(box(), 'w', 400) as { w: number }).w).toBe(0.9);
        expect((setBoxCell(box(), 'h', 0) as { h: number }).h).toBe(0.005);
        expect((setBoxCell(box(), 'y', -5) as { y: number }).y).toBe(0);
    });

    it('leaves the box alone for a value that is not a number', () => {
        const original = box();
        expect(setBoxCell(original, 'x', Number.NaN)).toBe(original);
    });

    it('edits a broken box: a missing size is held for the check but not written', () => {
        const broken = { x: 'left', style: 'plain', content: { kind: 'write-in' }, extra: 1 };
        const next = setBoxCell(broken, 'y', 500) as Record<string, unknown>;
        expect(next).toEqual({ ...broken, y: 199 / 200 });
        expect(setBoxCell('oops', 'x', 4)).toEqual({ x: 0.02 });
    });

    it('sets all four at once and keeps other keys', () => {
        const next = setBoxCells(box({ extra: true }), { x: 190, y: 5, w: 40, h: 40 });
        expect(next).toMatchObject({ x: 0.8, y: 0.025, w: 0.2, h: 0.2, extra: true });
    });
});

describe('content fields', () => {
    it('sets and removes keys of the content, keeping the others', () => {
        const stored = box({ content: { kind: 'choices', bind: 'a', columns: 2, mystery: 1 } });
        expect(setContentField(stored, 'columns', undefined)).toMatchObject({
            content: { kind: 'choices', bind: 'a', mystery: 1 }
        });
        expect((setContentField(stored, 'columns', undefined) as { content: object }).content).not.toHaveProperty(
            'columns'
        );
        expect(setContentFields(stored, { bind: 'b', columns: 3 })).toMatchObject({
            content: { bind: 'b', columns: 3 }
        });
    });

    it('makes content for a box without any', () => {
        expect(setContentField({ x: 0 }, 'lines', 4)).toEqual({ x: 0, content: { lines: 4 } });
    });
});

describe('boxes of a page', () => {
    it('appends, replaces and removes by stored place, leaving a missing place alone', () => {
        const start = doc([box(), 'oops']);
        const added = appendBox(start, 0, box({ title: 'New' }));
        expect(added.index).toBe(2);
        expect(boxesOf(added.document)).toHaveLength(3);
        expect(appendBox(start, 4, box()).index).toBe(-1);
        expect(boxesOf(replaceBox(start, 0, 1, { x: 1 }))[1]).toEqual({ x: 1 });
        expect(replaceBox(start, 0, 9, {})).toBe(start);
        expect(boxesOf(removeBox(start, 0, 1))).toHaveLength(1);
        expect(removeBox(start, 0, -1)).toBe(start);
        // The start is never changed.
        expect(boxesOf(start)).toHaveLength(2);
    });

    it('sets the rectangle of the box at a place', () => {
        const next = setRect(doc([box()]), 0, 0, { x: 500, y: 0, w: 10, h: 10 });
        expect(boxesOf(next)[0]).toMatchObject({ x: 0.95, y: 0, w: 0.05, h: 0.05 });
    });

    it('moves a box one place and stops at either end', () => {
        const [a, b, c] = [box({ title: 'a' }), box({ title: 'b' }), box({ title: 'c' })];
        const start = doc([a, b, c]);
        expect(boxesOf(moveBox(start, 0, 1, 1)).map((item) => item.title)).toEqual(['a', 'c', 'b']);
        expect(boxesOf(moveBox(start, 0, 1, -1)).map((item) => item.title)).toEqual(['b', 'a', 'c']);
        expect(moveBox(start, 0, 2, 1)).toBe(start);
        expect(moveBox(start, 0, 0, -1)).toBe(start);
    });

    it('duplicates a box a little down and right, kept on the page, with its unknown keys', () => {
        const copy = duplicateBox(doc([box({ mystery: 1 })]), 0, 0);
        expect(copy.index).toBe(1);
        expect(boxesOf(copy.document)[1]).toMatchObject({ x: 0.125, y: 0.125, mystery: 1 });
        const edge = duplicateBox(doc([box({ x: 0.5, y: 0.75 })]), 0, 0);
        const placed = boxesOf(edge.document)[1];
        // The box already touches the right and bottom edges, so the copy slides back onto the page.
        expect(placed.x).toBe(0.5);
        expect(placed.y).toBe(0.75);
        expect(duplicateBox(doc(['oops']), 0, 0).index).toBe(-1);
    });
});
