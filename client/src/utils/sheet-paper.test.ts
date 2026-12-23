import { describe, expect, it } from 'vitest';
import { fitScale, pageSize } from './sheet-paper';

describe('sheet paper', () => {
    it('turns the paper for a landscape page', () => {
        expect(pageSize('portrait')).toEqual({ width: 8.5, height: 11 });
        expect(pageSize('landscape')).toEqual({ width: 11, height: 8.5 });
    });

    it('shrinks a page to the width there is, and never enlarges it', () => {
        expect(fitScale(8.5, 408)).toBe(0.5);
        expect(fitScale(8.5, 2000)).toBe(1);
        expect(fitScale(8.5, null)).toBe(1);
    });
});
