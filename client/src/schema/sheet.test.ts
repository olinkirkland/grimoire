import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { loadWorldLeniently, parseWorld } from './index';
import { sheetBoxSchema, sheetSchema } from './sheet';

const box = (over: object = {}) => ({
    x: 0,
    y: 0,
    w: 0.5,
    h: 0.5,
    style: 'outlined',
    content: { kind: 'talents' },
    ...over
});
const withContent = (content: object) => sheetBoxSchema.safeParse(box({ content }));

/** The test world with these boxes on its one sheet page. */
const worldWith = (...boxes: object[]) => ({
    ...testWorld,
    sheet: { pages: [{ orientation: 'portrait', boxes }] }
});

function errorsOf(world: unknown) {
    const result = parseWorld(world);
    return result.ok ? [] : result.errors.map(({ path, message }) => `${path}: ${message}`);
}

const fallback = { id: 'fallback', name: 'Fallback' };

describe('sheet schema', () => {
    it('is optional, and needs at least one page', () => {
        const { sheet: _sheet, ...without } = testWorld;
        expect(parseWorld(without).ok).toBe(true);
        expect(sheetSchema.safeParse({ pages: [] }).success).toBe(false);
        expect(sheetSchema.safeParse({ pages: [{ orientation: 'sideways', boxes: [] }] }).success).toBe(false);
        expect(sheetSchema.safeParse({ pages: [{ orientation: 'landscape', boxes: [] }] }).success).toBe(true);
    });

    it('takes positions on the grid only', () => {
        for (const x of [0, 0.005, 0.07, 0.285, 0.5]) expect(sheetBoxSchema.safeParse(box({ x })).success).toBe(true);
        for (const x of [-0.005, 0.001, 0.3333, 1.005])
            expect(sheetBoxSchema.safeParse(box({ x })).success).toBe(false);
        expect(sheetBoxSchema.safeParse(box({ w: 0 })).success).toBe(false);
    });

    it('keeps every box on the page', () => {
        expect(sheetBoxSchema.safeParse(box({ x: 0.7, w: 0.3, y: 0.1, h: 0.9 })).success).toBe(true);
        expect(errorsOf(worldWith(box({ x: 0.7, w: 0.305 })))).toEqual([
            'sheet.pages[0].boxes[0].w: The box goes past the right edge of the page'
        ]);
        expect(errorsOf(worldWith(box({ y: 0.7, h: 0.305 })))).toEqual([
            'sheet.pages[0].boxes[0].h: The box goes past the bottom edge of the page'
        ]);
    });

    it('takes the eight kinds of content, each with its own fields', () => {
        for (const content of [
            { kind: 'text', body: 'Hi' },
            { kind: 'answer', bind: 'identity.name' },
            { kind: 'write-in' },
            { kind: 'write-in', lines: 4 },
            { kind: 'choices', bind: 'path', columns: 2 },
            { kind: 'stats', bind: 'stats' },
            { kind: 'marks', rows: [{ label: 'XP', shape: 'circle', count: 3 }, { count: 1 }] },
            { kind: 'talents' },
            { kind: 'image', bind: 'identity.portrait' },
            { kind: 'image', image: 'https://example.com/logo.png' }
        ])
            expect(withContent(content).success, JSON.stringify(content)).toBe(true);
        for (const content of [
            { kind: 'nope' },
            { kind: 'talents', bind: 'talents.chosen' },
            { kind: 'write-in', lines: -1 },
            { kind: 'marks', rows: [] },
            { kind: 'marks', rows: [{ count: 0 }] },
            { kind: 'image' },
            { kind: 'image', bind: 'identity.portrait', image: 'https://example.com/logo.png' },
            { kind: 'image', image: 'http://example.com/logo.png' }
        ])
            expect(withContent(content).success, JSON.stringify(content)).toBe(false);
    });
});

describe('sheet references', () => {
    it('flags an answer nothing writes, in a bind, a title and a text', () => {
        const errors = errorsOf(
            worldWith(
                box({ content: { kind: 'answer', bind: 'nope' } }),
                box({ title: '{{nope}} Talents' }),
                box({ content: { kind: 'text', body: 'I am {{nope}}' } })
            )
        );
        expect(errors).toHaveLength(3);
        expect(errors[0]).toBe('sheet.pages[0].boxes[0].content.bind: "nope" is not an existing bind');
        expect(errors[1]).toMatch(/^sheet\.pages\[0\]\.boxes\[1\]\.title: .*nope/);
        expect(errors[2]).toMatch(/^sheet\.pages\[0\]\.boxes\[2\]\.content\.body: .*nope/);
    });

    it('flags a block of the wrong type for the content', () => {
        const at = 'sheet.pages[0].boxes[0].content.bind: "identity.name" is answered by a text-field block; ';
        const wrong = (kind: string) => errorsOf(worldWith(box({ content: { kind, bind: 'identity.name' } })));
        expect(wrong('choices')).toEqual([
            `${at}"choices" needs one from a block of type choice or plus-minus or path-picker`
        ]);
        expect(wrong('stats')).toEqual([`${at}"stats" needs one from a block of type stats`]);
        expect(wrong('image')).toEqual([`${at}"image" needs one from a block of type image-picker`]);
    });

    it('takes one part of an answer', () => {
        expect(errorsOf(worldWith(box({ content: { kind: 'answer', bind: 'stats.brawn' } })))).toEqual([]);
        expect(errorsOf(worldWith(box({ content: { kind: 'answer', bind: 'stats.nope' } })))).toHaveLength(1);
    });

    it('flags a built-in image that does not exist', () => {
        expect(errorsOf(worldWith(box({ content: { kind: 'image', image: 'nope' } })))).toEqual([
            'sheet.pages[0].boxes[0].content.image: "nope" is not a built-in image'
        ]);
    });
});

describe('loading a sheet leniently', () => {
    const good = box({ title: 'Good' });

    it('drops only the boxes that are wrong, and reports each', () => {
        const doc = worldWith(
            box({ x: 0.9 }),
            good,
            box({ content: { kind: 'nope' } }),
            box({ content: { kind: 'answer', bind: 'nope' } }),
            'junk' as unknown as object
        );
        expect(errorsOf(doc).length).toBeGreaterThanOrEqual(3);
        const world = loadWorldLeniently(doc, fallback);
        expect(world.sheet).toEqual({ pages: [{ orientation: 'portrait', boxes: [good] }] });
        expect(world.steps).toHaveLength(testWorld.steps.length);
        expect(parseWorld(world).ok).toBe(true);
    });

    it('drops the box whose block is gone, along with that block', () => {
        const doc = JSON.parse(JSON.stringify(testWorld)) as { steps: { blocks: object[] }[]; sheet: unknown };
        doc.sheet = worldWith(good, box({ content: { kind: 'answer', bind: 'identity.name' } })).sheet;
        for (const step of doc.steps)
            step.blocks = step.blocks.map((block) =>
                JSON.stringify(block).includes('"identity.name"') ? { type: 'nope' } : block
            );
        const world = loadWorldLeniently(doc, fallback);
        expect(world.sheet?.pages[0].boxes).toEqual([good]);
        expect(parseWorld(world).ok).toBe(true);
    });

    it('reads a page with an unknown orientation as portrait, and leaves out a sheet with no pages', () => {
        const load = (sheet: unknown) => loadWorldLeniently({ ...testWorld, sheet }, fallback).sheet;
        expect(load({ pages: [{ orientation: 'sideways', boxes: [good] }] })?.pages[0]).toEqual({
            orientation: 'portrait',
            boxes: [good]
        });
        for (const sheet of ['junk', {}, { pages: [] }, { pages: ['junk'] }]) expect(load(sheet)).toBeUndefined();
    });
});
