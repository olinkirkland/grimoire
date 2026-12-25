import type { World } from '@/schema/world';
import { SHEET_GRID, type SheetBox, type SheetContentKind } from '@/schema/sheet';
import { IMAGE_IDS } from '@/utils/ui/images';
import { cellsOf, clampCells, setBoxCells, type Cells } from './sheet-box-edit';
import { sheetBindOptions } from './sheet-binds';
import { SNAP_CELLS } from './sheet-box-drag';

/** The margin new boxes keep from the page's edges, in cells (the same as an extra page's). */
export const NEW_BOX_MARGIN = 10;

/** The width and height of a new box of each kind, in cells. */
export const NEW_BOX_SIZE: Record<SheetContentKind, { w: number; h: number }> = {
    text: { w: 90, h: 40 },
    answer: { w: 90, h: 20 },
    'write-in': { w: 90, h: 50 },
    choices: { w: 90, h: 50 },
    stats: { w: 90, h: 30 },
    marks: { w: 90, h: 30 },
    talents: { w: 90, h: 60 },
    image: { w: 50, h: 50 }
};

/** What a new box of a kind needs from the world. Null: nothing; else the kinds of question it can be bound to. */
export function needsAnswer(kind: SheetContentKind): boolean {
    return kind === 'answer' || kind === 'choices' || kind === 'stats';
}

/** The first answer of the world that a new box of this kind can show, or null when there is none. */
export function firstBind(world: World | null | undefined, kind: SheetContentKind): string | null {
    return world ? (sheetBindOptions(world, kind)[0]?.value ?? null) : null;
}

/** Whether a new box of this kind can be made in this world. */
export function canAddKind(world: World | null | undefined, kind: SheetContentKind): boolean {
    return !needsAnswer(kind) || firstBind(world, kind) !== null;
}

/**
 * The first free place, row by row from the top left margin, where a box of `size` fits without lying on a box of
 * the page. Positions step from dot to dot (`SNAP_CELLS`). The top left margin when the page has no room.
 */
export function freeSpot(boxes: readonly unknown[], size: { w: number; h: number }): { x: number; y: number } {
    const taken: Cells[] = [];
    for (const raw of boxes) {
        const box = raw as Record<string, unknown> | null;
        const [x, y, w, h] = [box?.x, box?.y, box?.w, box?.h].map(cellsOf);
        if (x !== null && y !== null && w !== null && h !== null) taken.push({ x, y, w, h });
    }
    const limit = SHEET_GRID - NEW_BOX_MARGIN;
    for (let y = NEW_BOX_MARGIN; y + size.h <= limit; y += SNAP_CELLS) {
        for (let x = NEW_BOX_MARGIN; x + size.w <= limit; x += SNAP_CELLS) {
            const clear = taken.every(
                (box) => x + size.w <= box.x || box.x + box.w <= x || y + size.h <= box.y || box.y + box.h <= y
            );
            if (clear) return { x, y };
        }
    }
    return { x: NEW_BOX_MARGIN, y: NEW_BOX_MARGIN };
}

function contentOf(kind: SheetContentKind, world: World | null | undefined): SheetBox['content'] {
    switch (kind) {
        case 'text':
            return { kind, body: 'Write something here.' };
        case 'write-in':
            return { kind, lines: 6 };
        case 'marks':
            return { kind, rows: [{ label: 'Marks', count: 5 }] };
        case 'talents':
            return { kind };
        case 'image': {
            const bind = firstBind(world, kind);
            return bind ? { kind, bind } : { kind, image: IMAGE_IDS[0] };
        }
        default:
            return { kind, bind: firstBind(world, kind) ?? '' };
    }
}

/**
 * A new valid box of a kind at the first free spot among `boxes`. Null when it needs an answer the world lacks.
 */
export function newBox(
    kind: SheetContentKind,
    world: World | null | undefined,
    boxes: readonly unknown[]
): SheetBox | null {
    if (!canAddKind(world, kind)) return null;
    const size = NEW_BOX_SIZE[kind];
    const spot = freeSpot(boxes, size);
    const rect = clampCells({ ...spot, ...size });
    const base = { style: kind === 'image' ? 'plain' : 'outlined', content: contentOf(kind, world) } as const;
    return setBoxCells(base, rect) as unknown as SheetBox;
}
