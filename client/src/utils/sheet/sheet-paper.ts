import type { SheetOrientation } from '@/schema/sheet';

/** A sheet of paper, upright, in inches. */
export interface PaperSize {
    width: number;
    height: number;
}

export const US_LETTER: PaperSize = { width: 8.5, height: 11 };
export const A4: PaperSize = { width: 210 / 25.4, height: 297 / 25.4 };

/** The papers a sheet can be printed on. The only place that knows their sizes. */
export const PAPERS = { letter: US_LETTER, a4: A4 } as const;
export type PaperId = keyof typeof PAPERS;
export const PAPER_IDS = Object.keys(PAPERS) as PaperId[];
export const DEFAULT_PAPER: PaperId = 'letter';

/** CSS pixels per inch, on screen and in print. */
export const PX_PER_INCH = 96;

/** The paper as a page of this orientation lies. */
export function pageSize(orientation: SheetOrientation, paper: PaperSize = US_LETTER): PaperSize {
    return orientation === 'portrait' ? paper : { width: paper.height, height: paper.width };
}

/** How much to shrink a page `width` inches wide to fit `available` CSS px: 1 (true size) when it fits, or before measuring. */
export function fitScale(width: number, available: number | null): number {
    return available ? Math.min(1, available / (width * PX_PER_INCH)) : 1;
}

/** The name of the print page for a paper and orientation (`sheet-a4-landscape`), matched by `printPageCss`. */
export function printPageName(paper: PaperId, orientation: SheetOrientation): string {
    return `sheet-${paper}-${orientation}`;
}

/**
 * The print rules for every paper and orientation: a named `@page` of exactly that size without margins, and the
 * rule that gives each sheet page its name. Different sizes can then follow each other in one print.
 */
export function printPageCss(): string {
    const rules: string[] = [];
    for (const id of PAPER_IDS) {
        for (const orientation of ['portrait', 'landscape'] as const) {
            const { width, height } = pageSize(orientation, PAPERS[id]);
            const name = printPageName(id, orientation);
            rules.push(
                `@page ${name} { size: ${width.toFixed(4)}in ${height.toFixed(4)}in; margin: 0; }`,
                `@media print { [data-sheet-paper="${id}"][data-sheet-orientation="${orientation}"] { page: ${name}; } }`
            );
        }
    }
    return rules.join('\n');
}
