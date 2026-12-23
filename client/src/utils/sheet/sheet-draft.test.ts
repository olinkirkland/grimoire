import { describe, expect, it } from 'vitest';
import {
    addSheetPage,
    drawnPage,
    rawPageBoxes,
    rawSheetPages,
    removeSheetPage,
    setSheetOrientation,
    sheetBoxEntries
} from './sheet-draft';
import type { WorldDocument } from '@/utils/world/world-library';

const GOOD = { x: 0, y: 0, w: 0.5, h: 0.5, style: 'plain', title: 'The **name**', content: { kind: 'write-in' } };
const BROKEN = { x: 0, y: 0, w: 0.5, h: 0.5, style: 'plain', content: { kind: 'nope' } };
const doc = (sheet: unknown) => ({ id: 'a', name: 'A', sheet }) as unknown as WorldDocument;

describe('sheet draft helpers', () => {
    it('maps drawn boxes back to their stored places with a broken box first', () => {
        const document = doc({ pages: [{ orientation: 'landscape', boxes: [BROKEN, 'oops', GOOD, null, GOOD] }] });
        const drawn = drawnPage(document, 0, []);
        expect(drawn.indexes).toEqual([2, 4]);
        expect(drawn.boxes).toHaveLength(2);
        expect(drawn.orientation).toBe('landscape');
        const entries = sheetBoxEntries(document, 0, []);
        expect(entries.map((entry) => entry.drawn)).toEqual([false, false, true, false, true]);
        expect(entries[0].kind).toBe('nope');
        expect(entries[0].issues.length).toBeGreaterThan(0);
        expect(entries[1].issues).toEqual([{ path: '', message: 'Not a box' }]);
        expect(entries[2].title).toBe('The name');
    });

    it("leaves out a box the world's own check found a problem with", () => {
        const errors = [{ path: 'sheet.pages[0].boxes[1].content.bind', message: '"x" is not an existing bind' }];
        const entries = sheetBoxEntries(doc({ pages: [{ boxes: [GOOD, GOOD] }] }), 0, errors);
        expect(entries.map((entry) => entry.drawn)).toEqual([true, false]);
        expect(entries[1].issues).toEqual([{ path: 'content.bind', message: '"x" is not an existing bind' }]);
    });

    it('reads any shape without crashing', () => {
        for (const sheet of [undefined, null, 4, 'x', [], { pages: 'x' }, { pages: [7, null, [], { boxes: {} }] }]) {
            const document = doc(sheet);
            expect(Array.isArray(rawSheetPages(document))).toBe(true);
            expect(rawPageBoxes(document, 3)).toEqual([]);
            expect(drawnPage(document, 3, []).boxes).toEqual([]);
            expect(sheetBoxEntries(document, 0, [])).toEqual([]);
        }
    });

    it('adds a page to a malformed sheet, keeping its other keys, and leaves the original alone', () => {
        const original = doc({ pages: 'x', note: 1 });
        const { document, index } = addSheetPage(original);
        expect(index).toBe(0);
        expect(document.sheet).toEqual({ pages: [{ orientation: 'portrait', boxes: [] }], note: 1 });
        expect(original.sheet).toEqual({ pages: 'x', note: 1 });
        expect(addSheetPage(doc(5)).document.sheet).toEqual({ pages: [{ orientation: 'portrait', boxes: [] }] });
    });

    it('removes the sheet with its last page, and ignores a page that is not there', () => {
        const one = doc({ pages: [{ orientation: 'portrait', boxes: [] }] });
        expect('sheet' in removeSheetPage(one, 0)).toBe(false);
        expect(removeSheetPage(one, 4)).toBe(one);
    });

    it('turns a page that is not an object into an empty one with the orientation', () => {
        const next = setSheetOrientation(doc({ pages: [5] }), 0, 'landscape');
        expect(next.sheet).toEqual({ pages: [{ boxes: [], orientation: 'landscape' }] });
    });
});
