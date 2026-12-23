import { describe, expect, it } from 'vitest';
import { clampIndex, moveItem, removeAt } from './array';

const LETTERS = ['a', 'b', 'c', 'd'];

describe('array helpers', () => {
    it('removes the item at a place and leaves the list it was given alone', () => {
        expect(removeAt(LETTERS, 1)).toEqual(['a', 'c', 'd']);
        expect(LETTERS).toHaveLength(4);
    });

    it('removes nothing when the place is out of range', () => {
        expect(removeAt(LETTERS, 4)).toEqual(LETTERS);
        expect(removeAt(LETTERS, -1)).toEqual(LETTERS);
        expect(removeAt(LETTERS, 4)).not.toBe(LETTERS);
    });

    it('moves an item forward and back to its place after the move', () => {
        expect(moveItem(LETTERS, 0, 2)).toEqual(['b', 'c', 'a', 'd']);
        expect(moveItem(LETTERS, 3, 1)).toEqual(['a', 'd', 'b', 'c']);
        expect(moveItem(LETTERS, 1, 1)).toEqual(LETTERS);
        expect(LETTERS).toEqual(['a', 'b', 'c', 'd']);
    });

    it('keeps the order when either place is out of range', () => {
        for (const [from, to] of [
            [-1, 0],
            [4, 0],
            [0, -1],
            [0, 4]
        ])
            expect(moveItem(LETTERS, from, to)).toEqual(LETTERS);
        expect(moveItem([], 0, 0)).toEqual([]);
    });

    it('clamps a place to the list', () => {
        expect(clampIndex(-3, 4)).toBe(0);
        expect(clampIndex(2, 4)).toBe(2);
        expect(clampIndex(9, 4)).toBe(3);
        expect(clampIndex(1, 0)).toBe(0);
    });
});
