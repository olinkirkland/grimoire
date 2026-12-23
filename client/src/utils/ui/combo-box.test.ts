import { describe, expect, it } from 'vitest';
import { removeAt } from '@/utils/array';
import { addValue, labelOf, matchingOptions, moveValue, normalizeOptions, valueForText, wrapIndex } from './combo-box';

const options = normalizeOptions([
    'magic',
    { value: 'heritage-folk', label: 'Folk names' },
    { value: 'bare', label: ' ' }
]);

describe('combo-box', () => {
    it('fills in labels and looks them up, falling back to the value', () => {
        expect(options.map((option) => option.label)).toEqual(['magic', 'Folk names', 'bare']);
        expect(labelOf('heritage-folk', options)).toBe('Folk names');
        expect(labelOf('gone', options)).toBe('gone');
    });

    it('filters by label or value, case ignored, leaving out chosen values', () => {
        expect(matchingOptions(options, [], '').map((o) => o.value)).toEqual(['magic', 'heritage-folk', 'bare']);
        expect(matchingOptions(options, ['magic'], '').map((o) => o.value)).toEqual(['heritage-folk', 'bare']);
        expect(matchingOptions(options, [], 'FOLK').map((o) => o.value)).toEqual(['heritage-folk']);
        expect(matchingOptions(options, [], 'heritage').map((o) => o.value)).toEqual(['heritage-folk']);
        expect(matchingOptions(options, [], 'zzz')).toEqual([]);
    });

    it('turns typed text into an option, a custom value or nothing', () => {
        expect(valueForText(' folk NAMES ', options, false)).toBe('heritage-folk');
        expect(valueForText('Magic', options, true)).toBe('magic');
        expect(valueForText(' fresh ', options, true)).toBe('fresh');
        expect(valueForText('fresh', options, false)).toBeNull();
        expect(valueForText('   ', options, true)).toBeNull();
    });

    it('adds a value once, ignoring blanks and repeats', () => {
        expect(addValue(['a'], 'b')).toEqual(['a', 'b']);
        expect(addValue(['a'], 'a')).toEqual(['a']);
        expect(addValue(['a'], null)).toEqual(['a']);
    });

    it('removes by place', () => {
        expect(removeAt(['a', 'b', 'c'], 1)).toEqual(['a', 'c']);
        expect(removeAt(['a'], 5)).toEqual(['a']);
    });

    it('moves a value, clamping the target', () => {
        expect(moveValue(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
        expect(moveValue(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
        expect(moveValue(['a', 'b', 'c'], 1, 9)).toEqual(['a', 'c', 'b']);
        expect(moveValue(['a', 'b'], 4, 0)).toEqual(['a', 'b']);
    });

    it('moves the highlight with the up and down arrows, wrapping past the ends', () => {
        expect([-1, 0, 2].map((index) => wrapIndex(index, 'ArrowDown', 3))).toEqual([0, 1, 0]);
        expect([-1, 0, 2].map((index) => wrapIndex(index, 'ArrowUp', 3))).toEqual([2, 2, 1]);
        expect(wrapIndex(0, 'Home', 3)).toBeNull();
        expect(wrapIndex(-1, 'ArrowDown', 0)).toBeNull();
    });
});
