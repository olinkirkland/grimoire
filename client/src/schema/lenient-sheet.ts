import { record } from '@/utils/record';
import type { CrossRefIssue } from './cross-refs';
import { sheetBoxSchema, sheetOrientationSchema, type Sheet } from './sheet';
import type { World } from './world';

/**
 * The sheet of any document: each box that fails its own check is left out, and a page whose orientation can't be
 * used is portrait. Undefined when no page is left.
 */
export function readSheet(input: unknown): Sheet | undefined {
    const pages = record(input)?.pages;
    if (!Array.isArray(pages)) return undefined;
    const read = pages.flatMap((value: unknown) => {
        const page = record(value);
        if (!page) return [];
        const orientation = sheetOrientationSchema.safeParse(page.orientation);
        const boxes = (Array.isArray(page.boxes) ? (page.boxes as unknown[]) : []).flatMap((item) => {
            const box = sheetBoxSchema.safeParse(item);
            return box.success ? [box.data] : [];
        });
        return [{ orientation: orientation.success ? orientation.data : ('portrait' as const), boxes }];
    });
    return read.length ? { pages: read } : undefined;
}

/** The world without the sheet boxes that issues point into. Itself when none does. */
export function withoutSheetBoxes(world: World, issues: CrossRefIssue[]): World {
    const gone = new Set(
        issues.filter(({ path }) => path[0] === 'sheet').map(({ path }) => `${String(path[2])}.${String(path[4])}`)
    );
    if (!gone.size || !world.sheet) return world;
    const pages = world.sheet.pages.map((page, p) => ({
        ...page,
        boxes: page.boxes.filter((_box, b) => !gone.has(`${p}.${b}`))
    }));
    return { ...world, sheet: { ...world.sheet, pages } };
}
