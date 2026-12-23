import { sheetBoxSchema, type SheetContentKind } from '@/schema/sheet';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { canAddKind, firstBind, freeSpot, newBox, NEW_BOX_MARGIN, NEW_BOX_SIZE } from './sheet-box-new';
import { sheetBindOptions } from './sheet-binds';
import { SHEET_KINDS } from './sheet-box-name';
import { loadDocument, type WorldDocument } from '@/utils/world/world-library';

const world = loadDocument(testWorld, 'test').world;
const bare = loadDocument({ ...testWorld, steps: [{ ...testWorld.steps[0], blocks: [] }], talents: [] }, 'bare').world;

describe('new sheet boxes', () => {
    it.each(SHEET_KINDS)('makes a valid %s box', (kind) => {
        const box = newBox(kind, world, []);
        expect(sheetBoxSchema.safeParse(box).success).toBe(true);
        expect(box?.content.kind).toBe(kind);
    });

    it('binds the kinds that need an answer to the first question that fits', () => {
        expect(newBox('answer', world, [])?.content).toEqual({ kind: 'answer', bind: 'heritage.name' });
        expect(newBox('choices', world, [])?.content).toEqual({ kind: 'choices', bind: 'background' });
        expect(newBox('stats', world, [])?.content).toEqual({ kind: 'stats', bind: 'stats' });
    });

    it('starts an image on the first Image Picker, else a built-in image', () => {
        expect(newBox('image', world, [])?.content).toEqual({ kind: 'image', bind: 'identity.portrait' });
        const content = newBox('image', bare, [])?.content as { image?: string };
        expect(content.image).toBeTruthy();
        expect(sheetBoxSchema.safeParse(newBox('image', bare, [])).success).toBe(true);
    });

    it('refuses a kind that needs a question the system lacks', () => {
        for (const kind of ['answer', 'choices', 'stats'] as SheetContentKind[]) {
            expect(canAddKind(bare, kind)).toBe(false);
            expect(newBox(kind, bare, [])).toBeNull();
            expect(firstBind(bare, kind)).toBeNull();
        }
        for (const kind of ['text', 'write-in', 'marks', 'talents', 'image'] as SheetContentKind[])
            expect(canAddKind(bare, kind)).toBe(true);
    });

    it('goes at the top left margin on an empty page, in a sensible size', () => {
        const box = newBox('text', world, []);
        expect(box).toMatchObject({
            x: NEW_BOX_MARGIN / 200,
            y: NEW_BOX_MARGIN / 200,
            w: NEW_BOX_SIZE.text.w / 200,
            h: NEW_BOX_SIZE.text.h / 200
        });
    });
});

describe('the free spot', () => {
    const size = { w: 90, h: 40 };
    const taken = (x: number, y: number, w: number, h: number) => ({ x: x / 200, y: y / 200, w: w / 200, h: h / 200 });

    it('is the top left margin when nothing is there', () => {
        expect(freeSpot([], size)).toEqual({ x: 10, y: 10 });
    });

    it('goes right of a box, then down when a row is full', () => {
        expect(freeSpot([taken(10, 10, 90, 40)], size)).toEqual({ x: 100, y: 10 });
        expect(freeSpot([taken(10, 10, 90, 40), taken(100, 10, 90, 40)], size)).toEqual({ x: 10, y: 50 });
    });

    it('ignores boxes that are broken, and falls back to the margin when the page is full', () => {
        expect(freeSpot([{ x: 'a' }, null, 'oops'], size)).toEqual({ x: 10, y: 10 });
        expect(freeSpot([taken(0, 0, 200, 200)], size)).toEqual({ x: 10, y: 10 });
    });
});

describe('answers a box can show', () => {
    it('lists only the questions that fit, named by their label', () => {
        expect(sheetBindOptions(world, 'stats').map((o) => o.value)).toEqual(['stats']);
        expect(sheetBindOptions(world, 'choices').map((o) => o.value)).toContain('personality.traits');
        expect(sheetBindOptions(world, 'choices').map((o) => o.value)).not.toContain('stats');
        expect(sheetBindOptions(world, 'image').map((o) => o.value)).toEqual(['identity.portrait']);
        const name = sheetBindOptions(world, 'answer').find((o) => o.value === 'identity.name');
        expect(name?.label).toBe('Name (identity.name)');
    });

    it('also offers the parts of an answer', () => {
        const values = sheetBindOptions(world, 'answer').map((o) => o.value);
        expect(values).toContain('personality.traits.plus');
        expect(values.some((value) => value.startsWith('stats.'))).toBe(true);
        expect(sheetBindOptions(world, 'stats').some((o) => o.value.startsWith('stats.'))).toBe(false);
    });

    it('is unchanged by a document type', () => {
        expect((testWorld as unknown as WorldDocument).id).toBeTruthy();
    });
});
