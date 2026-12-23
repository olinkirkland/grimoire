import { SHEET_GRID, toCells } from '@/schema/sheet';
import { moveItem, removeAt } from '@/utils/array';
import { setField } from '@/utils/block-fields';
import { record } from '@/utils/record';
import { rawPageBoxes, rawSheetPages } from './sheet-draft';
import type { WorldDocument } from '@/utils/world/world-library';

/**
 * Pure changes to the boxes of a stored sheet page. The draft may hold any shape, so a box is `unknown` here: broken
 * boxes can be edited, moved and removed, and keys these helpers don't know are kept. Indexes are places in the
 * stored `boxes`. Each change returns a new document; one that changes nothing returns the document it was given.
 */

/** A box's left, top, width and height in whole grid cells. */
export interface Cells {
    x: number;
    y: number;
    w: number;
    h: number;
}

export type CellKey = keyof Cells;

/** How far a copy sits from its original, in cells. */
export const DUPLICATE_OFFSET = 5;

/** A stored fraction of the page as grid cells, or null when it isn't a finite number. */
export function cellsOf(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? toCells(value) : null;
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/** A box's rectangle in cells; what is missing or broken reads as 0 (at least 1 for a size) so it can still be held on the page. */
export function readCells(box: unknown): Cells {
    const fields = record(box) ?? {};
    return {
        x: cellsOf(fields.x) ?? 0,
        y: cellsOf(fields.y) ?? 0,
        w: Math.max(1, cellsOf(fields.w) ?? 1),
        h: Math.max(1, cellsOf(fields.h) ?? 1)
    };
}

/** A rectangle rounded to whole cells and held on the page: sizes at least 1, the box inside the page. */
export function clampCells(rect: Cells): Cells {
    const w = clamp(Math.round(rect.w), 1, SHEET_GRID);
    const h = clamp(Math.round(rect.h), 1, SHEET_GRID);
    return {
        w,
        h,
        x: clamp(Math.round(rect.x), 0, SHEET_GRID - w),
        y: clamp(Math.round(rect.y), 0, SHEET_GRID - h)
    };
}

/** The exact stored fraction of a number of cells. */
const fraction = (cells: number) => cells / SHEET_GRID;

/** Writes all four of a rectangle (held on the page) into a box. Other keys stay. */
export function setBoxCells(box: unknown, rect: Cells): Record<string, unknown> {
    const { x, y, w, h } = clampCells(rect);
    const fields = record(box) ?? {};
    return { ...fields, x: fraction(x), y: fraction(y), w: fraction(w), h: fraction(h) };
}

/**
 * Sets one of a box's four numbers, in cells, held on the page next to the other three (a missing one counts as 0 or
 * 1 for the check only and is not written). A value that isn't a number leaves the box as it was.
 */
export function setBoxCell(box: unknown, key: CellKey, cells: number): unknown {
    if (!Number.isFinite(cells)) return box;
    const rect = clampCells(readCells(box));
    // A position stops where the box would cross the far edge; a size stops at the page's edge, never moving the box.
    const room = { x: SHEET_GRID - rect.w, y: SHEET_GRID - rect.h, w: SHEET_GRID - rect.x, h: SHEET_GRID - rect.y };
    const min = key === 'w' || key === 'h' ? 1 : 0;
    return setField(box, key, fraction(clamp(Math.round(cells), min, room[key])));
}

/** Sets keys of the box's content, which keeps its others; `undefined` removes a key. A box without content gets one. */
export function setContentFields(box: unknown, changes: Record<string, unknown>): unknown {
    let content: unknown = record(box)?.content;
    for (const [key, value] of Object.entries(changes)) content = setField(content, key, value);
    return setField(box, 'content', content);
}

/** Sets one key of the box's content; `undefined` removes it. */
export function setContentField(box: unknown, key: string, value: unknown): unknown {
    return setContentFields(box, { [key]: value });
}

function replaceBoxes(document: WorldDocument, page: number, boxes: unknown[]): WorldDocument {
    const pages = rawSheetPages(document);
    const current = record(pages[page]);
    if (!current) return document;
    return {
        ...document,
        sheet: {
            ...(record(document.sheet) ?? {}),
            pages: pages.map((item, i) => (i === page ? { ...current, boxes } : item))
        }
    };
}

const exists = (document: WorldDocument, page: number, index: number) =>
    Number.isInteger(index) && index >= 0 && index < rawPageBoxes(document, page).length;

/** Adds a box at the end of the page's boxes (drawn on top). Returns its place, or -1 when there is no such page. */
export function appendBox(
    document: WorldDocument,
    page: number,
    box: unknown
): { document: WorldDocument; index: number } {
    if (!record(rawSheetPages(document)[page])) return { document, index: -1 };
    const boxes = rawPageBoxes(document, page);
    return { document: replaceBoxes(document, page, [...boxes, box]), index: boxes.length };
}

/** Puts `box` in the place of the box at `index`. */
export function replaceBox(document: WorldDocument, page: number, index: number, box: unknown): WorldDocument {
    if (!exists(document, page, index)) return document;
    const boxes = rawPageBoxes(document, page);
    return replaceBoxes(
        document,
        page,
        boxes.map((item, i) => (i === index ? box : item))
    );
}

/** Sets a box's position and size (whole cells, held on the page). */
export function setRect(document: WorldDocument, page: number, index: number, rect: Cells): WorldDocument {
    if (!exists(document, page, index)) return document;
    return replaceBox(document, page, index, setBoxCells(rawPageBoxes(document, page)[index], rect));
}

export function removeBox(document: WorldDocument, page: number, index: number): WorldDocument {
    if (!exists(document, page, index)) return document;
    return replaceBoxes(document, page, removeAt(rawPageBoxes(document, page), index));
}

/** Moves a box by `delta` places in drawing order (later is on top). Unchanged at either end. */
export function moveBox(document: WorldDocument, page: number, index: number, delta: number): WorldDocument {
    const to = index + delta;
    if (!exists(document, page, index) || !exists(document, page, to)) return document;
    return replaceBoxes(document, page, moveItem(rawPageBoxes(document, page), index, to));
}

/** A copy of the box a little down and right, held on the page, added on top. A box that isn't an object has none. */
export function duplicateBox(
    document: WorldDocument,
    page: number,
    index: number
): { document: WorldDocument; index: number } {
    const original = rawPageBoxes(document, page)[index];
    if (!record(original)) return { document, index: -1 };
    const copy = structuredClone(original) as Record<string, unknown>;
    const cells = readCells(copy);
    const placed = clampCells({ ...cells, x: cells.x + DUPLICATE_OFFSET, y: cells.y + DUPLICATE_OFFSET });
    // A box that went past the edge slides back instead, so the copy never lies on top of its original at the corner.
    const moved = setBoxCells(copy, { ...cells, x: placed.x, y: placed.y });
    return appendBox(document, page, moved);
}
