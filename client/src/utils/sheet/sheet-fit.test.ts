import { describe, expect, it } from 'vitest';
import {
    continuationCapacity,
    isDrawnLeaf,
    mergeBlocks,
    fits,
    fitSizes,
    flows,
    SHEET_BASE_PT,
    SHEET_MIN_PT,
    splitSlices
} from './sheet-fit';

describe('sheet fit', () => {
    it('steps the text from its size down to the minimum, ending exactly on it', () => {
        const sizes = fitSizes();
        expect(sizes[0]).toBe(SHEET_BASE_PT);
        expect(sizes.at(-1)).toBe(SHEET_MIN_PT);
        expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    });

    it('only lets text-like content shrink and split', () => {
        expect(flows('talents')).toBe(true);
        expect(flows('stats')).toBe(false);
        expect(flows('image')).toBe(false);
        expect(flows('write-in')).toBe(false);
        expect(flows('marks')).toBe(false);
    });

    it('treats a rounding error as fitting', () => {
        expect(fits(100.4, 100)).toBe(true);
        expect(fits(102, 100)).toBe(false);
    });

    it('keeps content that fits in one slice', () => {
        expect(splitSlices(80, [20, 40], [100], 10)).toEqual([{ start: 0, end: 80 }]);
    });

    it('breaks between items and loses nothing', () => {
        const slices = splitSlices(300, [50, 100, 150, 200, 250], [120, 120], 10);
        expect(slices).toEqual([
            { start: 0, end: 100 },
            { start: 100, end: 200 },
            { start: 200, end: 300 }
        ]);
    });

    it('uses a different room on the first page than on the others', () => {
        const slices = splitSlices(300, [50, 100, 150, 200, 250], [60, 160], 10);
        expect(slices[0]).toEqual({ start: 0, end: 50 });
        expect(slices[1].end - slices[1].start).toBeLessThanOrEqual(160);
        expect(slices.at(-1)?.end).toBe(300);
    });

    it('cuts one item taller than a page between lines, and ends', () => {
        const slices = splitSlices(500, [], [95], 10);
        expect(slices[0]).toEqual({ start: 0, end: 90 });
        for (let i = 1; i < slices.length; i++) expect(slices[i].start).toBe(slices[i - 1].end);
        expect(slices.at(-1)?.end).toBe(500);
        expect(slices.length).toBe(6);
    });

    it('always moves on, even where a page is shorter than a line', () => {
        const slices = splitSlices(50, [], [3], 10);
        expect(slices.length).toBe(5);
        expect(slices.at(-1)?.end).toBe(50);
    });

    it('works out the room on an extra page from the box chrome', () => {
        expect(continuationCapacity(1000, 40)).toBe(860);
    });

    it('merges lines that overlap, as in columns side by side', () => {
        expect(
            mergeBlocks([
                { start: 0, end: 10 },
                { start: 5, end: 15 },
                { start: 20, end: 30 }
            ])
        ).toEqual([
            { start: 0, end: 15 },
            { start: 20, end: 30 }
        ]);
    });

    it('cuts text at a gap between lines, not at a multiple of the line height', () => {
        // paragraphs of lines 12 tall, with 8 between paragraphs: lines at 0-12, 12-24 | 32-44, 44-56 | 64-76
        const blocks = [0, 12, 32, 44, 64].map((start) => ({ start, end: start + 12 }));
        const slices = splitSlices(76, [], [50], 12, blocks);
        expect(slices).toEqual([
            { start: 0, end: 44 },
            { start: 44, end: 76 }
        ]);
    });

    it('prefers a paragraph boundary to a gap between lines', () => {
        const blocks = [0, 12, 32, 44, 64].map((start) => ({ start, end: start + 12 }));
        expect(splitSlices(76, [32, 64], [50], 12, blocks)[0]).toEqual({ start: 0, end: 32 });
    });

    it('never takes a break that crosses a line', () => {
        const blocks = [
            { start: 0, end: 30 },
            { start: 40, end: 70 }
        ];
        // 20 is an "item" top, but a line runs through it
        expect(splitSlices(70, [20], [45], 10, blocks)[0].end).toBe(35);
    });

    it('cuts one oversized item at the real gaps between its uneven lines', () => {
        const blocks = [
            { start: 0, end: 10 },
            { start: 10, end: 30 },
            { start: 31, end: 41 },
            { start: 41, end: 61 }
        ];
        const slices = splitSlices(61, [], [45], 10, blocks);
        expect(slices.map((s) => s.end)).toEqual([41, 61]);
    });

    it('cuts between lines of two columns only where both have a gap', () => {
        const left = [0, 20, 40].map((start) => ({ start, end: start + 18 }));
        const right = [0, 10, 30].map((start) => ({ start, end: start + 18 }));
        // right's lines cover 0-28 and 30-48; left's 0-18, 20-38, 40-58: the only gaps are at 20 (not: right runs
        // through 10-28) and 30 (left runs through 20-38), so the cut falls at 40 with its gap above it.
        const slices = splitSlices(58, [], [45], 10, [...left, ...right]);
        expect(slices[0].end).toBe(40);
    });

    it('counts only elements without text or elements inside as drawn things', () => {
        expect(isDrawnLeaf({ childElementCount: 0, textContent: 'A long answer' })).toBe(false);
        expect(isDrawnLeaf({ childElementCount: 0, textContent: '  ' })).toBe(true);
        expect(isDrawnLeaf({ childElementCount: 2, textContent: '' })).toBe(false);
    });

    it('cuts between lines that overlap slightly, in the middle of the overlap', () => {
        // 14 px lines, 15 px apart, so each overlaps the next by 2 px; the line height of the wrapper is only 10
        const blocks = [0, 1, 2, 3, 4].map((n) => ({ start: n * 15 - 1 + 1, end: n * 15 + 15 }));
        const slices = splitSlices(75, [], [50], 10, blocks, 3);
        expect(slices.map((s) => s.end)).toEqual([45, 75]);
        // a cut never lands within a line apart from that overlap
        for (const { end } of slices.slice(0, -1)) expect(end % 15).toBe(0);
    });

    it('would merge the whole paragraph without the allowed overlap', () => {
        const blocks = [0, 14, 28].map((start) => ({ start, end: start + 16 }));
        expect(mergeBlocks(blocks)).toHaveLength(1);
        expect(mergeBlocks(blocks, 3)).toHaveLength(3);
    });
});
