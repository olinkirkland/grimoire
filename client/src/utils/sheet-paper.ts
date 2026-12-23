import type { SheetOrientation } from '@/schema/sheet';

/** A sheet of paper, upright, in inches. */
export interface PaperSize {
    width: number;
    height: number;
}

export const US_LETTER: PaperSize = { width: 8.5, height: 11 };

/** CSS pixels per inch, on screen and in print. */
const PX_PER_INCH = 96;

/** The paper as a page of this orientation lies. */
export function pageSize(orientation: SheetOrientation, paper: PaperSize = US_LETTER): PaperSize {
    return orientation === 'portrait' ? paper : { width: paper.height, height: paper.width };
}

/** How much to shrink a page `width` inches wide to fit `available` CSS px: 1 (true size) when it fits, or before measuring. */
export function fitScale(width: number, available: number | null): number {
    return available ? Math.min(1, available / (width * PX_PER_INCH)) : 1;
}
