import { describe, expect, it } from 'vitest';
import { A4, fitScale, PAPER_IDS, pageSize, printPageCss, printPageName } from './sheet-paper';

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

describe('sheet paper sizes', () => {
    it('knows A4 as 210 x 297 mm, turned for landscape', () => {
        expect(A4.width * 25.4).toBeCloseTo(210);
        expect(pageSize('landscape', A4).height * 25.4).toBeCloseTo(210);
    });

    it('writes a named page rule for every paper and orientation', () => {
        const css = printPageCss();
        for (const id of PAPER_IDS) {
            expect(css).toContain(`@page ${printPageName(id, 'portrait')} {`);
            expect(css).toContain(`@page ${printPageName(id, 'landscape')} {`);
        }
        expect(css).toContain('size: 8.5000in 11.0000in; margin: 0;');
        expect(css).toContain('size: 11.0000in 8.5000in; margin: 0;');
    });
});
