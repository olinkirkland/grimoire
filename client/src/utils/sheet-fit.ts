import type { SheetContentKind } from '@/schema/sheet';

/** The sheet's text size, and the smallest it is shrunk to (in pt) before the rest moves to an extra page. */
export const SHEET_BASE_PT = 8;
export const SHEET_MIN_PT = 6;
export const SHEET_STEP_PT = 0.5;

/** Where an extra page's box sits: this fraction of the page from the top, as tall as the page less both margins. */
export const CONTINUATION_MARGIN = 0.05;

/** Heights this close (CSS px) count as equal, so rounding never triggers a split. */
const TOLERANCE = 0.75;

/** The kinds whose size depends on their text. The others (images, write-in lines, marks, stat boxes) are fixed in size. */
const FLOWING: ReadonlySet<SheetContentKind> = new Set(['text', 'answer', 'choices', 'talents']);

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

/** Merges overlapping stretches (the lines of side-by-side columns, say) into the stretches nothing may be cut through. */
export function mergeBlocks(stretches: Slice[]): Slice[] {
    const merged: Slice[] = [];
    for (const stretch of [...stretches].filter((s) => s.end > s.start).sort((a, b) => a.start - b.start)) {
        const last = merged.at(-1);
        if (last && stretch.start < last.end - 0.01) last.end = Math.max(last.end, stretch.end);
        else merged.push({ ...stretch });
    }
    return merged;
}

/**
 * Cuts content `total` px tall into slices that each fit their page. `capacities[i]` is the room on page `i` (the
 * last one repeats). `blocks` are the measured line boxes and other fixed things (merged), which no cut may cross.
 * A slice ends at the latest of: an item or paragraph boundary (`breaks`), else the top of a block (a gap between
 * lines), else, only if one block is taller than the page, a whole number of lines (`lineHeight`). Slices follow each
 * other exactly, so nothing is lost or repeated, and each is at least one line, so this always ends.
 */
export function splitSlices(
    total: number,
    breaks: number[],
    capacities: number[],
    lineHeight: number,
    blocks: Slice[] = []
): Slice[] {
    const slices: Slice[] = [];
    const line = Math.max(1, lineHeight);
    const merged = mergeBlocks(blocks);
    const crosses = (y: number) => merged.some((block) => block.start + 0.01 < y && y < block.end - 0.01);
    const items = [...new Set(breaks)].filter((value) => value > 0 && value < total && !crosses(value));
    const gaps = merged.map((block) => block.start).filter((value) => value > 0 && value < total);
    let start = 0;
    while (total - start > TOLERANCE) {
        const room = Math.max(line, capacities[Math.min(slices.length, capacities.length - 1)] ?? line);
        if (fits(total - start, room)) {
            slices.push({ start, end: total });
            break;
        }
        const reach = (list: number[]) =>
            list.filter((value) => value > start && value - start <= room + TOLERANCE).sort((a, b) => b - a)[0];
        let end = reach(items) ?? reach(gaps) ?? start;
        // Nothing to cut between within reach: one line or item is taller than the page, so cut by whole lines.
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
