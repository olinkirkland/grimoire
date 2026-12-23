import type { SheetContentKind } from '@/schema/sheet';

/** The sheet's text size, and the smallest it is shrunk to (in pt) before the rest moves to an extra page. */
export const SHEET_BASE_PT = 8;
export const SHEET_MIN_PT = 6;
export const SHEET_STEP_PT = 0.5;

/** Where an extra page's box sits: this fraction of the page from the top, as tall as the page less both margins. */
export const CONTINUATION_MARGIN = 0.05;

/** Heights this close (CSS px) count as equal, so rounding never triggers a split. */
const TOLERANCE = 0.75;

/** The kinds whose size depends on their text. The others (images, write-in lines, marks) are fixed in size. */
const FLOWING: ReadonlySet<SheetContentKind> = new Set(['text', 'answer', 'choices', 'stats', 'talents']);

export function flows(kind: SheetContentKind): boolean {
    return FLOWING.has(kind);
}

/** Text sizes to try, largest first. */
export function fitSizes(): number[] {
    const sizes: number[] = [];
    for (let pt = SHEET_BASE_PT; pt > SHEET_MIN_PT; pt -= SHEET_STEP_PT) sizes.push(pt);
    sizes.push(SHEET_MIN_PT);
    return sizes;
}

/** A stretch of a box's content, in CSS px from its top. */
export interface Slice {
    start: number;
    end: number;
}

export function fits(contentHeight: number, capacity: number): boolean {
    return contentHeight <= capacity + TOLERANCE;
}

/**
 * Cuts content `total` px tall into slices that each fit their page. `capacities[i]` is the room on page `i` (the
 * last one repeats). `breaks` are the tops of items (talents, choices, paragraphs): a slice ends at the latest one
 * that fits, so no item is split. An item taller than a page is cut in whole lines (`lineHeight`). Slices follow each
 * other exactly, so nothing is lost or repeated, and each is at least one line, so this always ends.
 */
export function splitSlices(total: number, breaks: number[], capacities: number[], lineHeight: number): Slice[] {
    const slices: Slice[] = [];
    const line = Math.max(1, lineHeight);
    const candidates = [...new Set(breaks)].filter((value) => value > 0 && value < total).sort((a, b) => a - b);
    let start = 0;
    while (total - start > TOLERANCE) {
        const room = Math.max(line, capacities[Math.min(slices.length, capacities.length - 1)] ?? line);
        if (fits(total - start, room)) {
            slices.push({ start, end: total });
            break;
        }
        let end = start;
        for (const value of candidates) {
            if (value <= start) continue;
            if (value - start > room + TOLERANCE) break;
            end = value;
        }
        // No item boundary within reach: one item is taller than the page, so cut it between lines.
        if (end <= start) end = Math.min(total, start + Math.max(1, Math.floor((room + TOLERANCE) / line)) * line);
        slices.push({ start, end });
        start = end;
    }
    return slices.length ? slices : [{ start: 0, end: total }];
}

/** The room for content on an extra page: the page's usable height less the box's own title and padding. */
export function continuationCapacity(pageHeight: number, chrome: number): number {
    return pageHeight * (1 - 2 * CONTINUATION_MARGIN) - chrome;
}
