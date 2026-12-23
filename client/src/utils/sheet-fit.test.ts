import { describe, expect, it } from 'vitest';
import { continuationCapacity, fits, fitSizes, flows, SHEET_BASE_PT, SHEET_MIN_PT, splitSlices } from './sheet-fit';

describe('sheet fit', () => {
    it('steps the text from its size down to the minimum, ending exactly on it', () => {
        const sizes = fitSizes();
        expect(sizes[0]).toBe(SHEET_BASE_PT);
        expect(sizes.at(-1)).toBe(SHEET_MIN_PT);
        expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
    });

    it('only lets text-like content shrink and split', () => {
        expect(flows('talents')).toBe(true);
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
});
