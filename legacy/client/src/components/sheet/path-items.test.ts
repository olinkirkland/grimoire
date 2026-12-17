import { describe, expect, it } from 'vitest';
import { countFitting, type PathItem } from './path-items';

const talent: PathItem = { kind: 'talent', id: 'familiar', core: false };
const subhead: PathItem = { kind: 'subhead', label: 'path-talents' };

describe('countFitting', () => {
    it('keeps every item that fits, allowing for sub-pixel rounding', () => {
        expect(countFitting([100, 100, 100], 300)).toBe(3);
        expect(countFitting([100, 100, 100.4], 300)).toBe(3);
        expect(countFitting([100, 100, 101], 300)).toBe(2);
    });

    it('keeps at least one item even when it alone is too tall', () => {
        expect(countFitting([500, 100], 300)).toBe(1);
    });

    it('never ends a page on a subhead', () => {
        const items = [subhead, talent, subhead, talent, talent];
        expect(countFitting([20, 100, 20, 100, 100], 150, items)).toBe(2);
    });
});
