import { describe, expect, it } from 'vitest';
import { canvasBlockAt, canvasBlocks, frameNumber, loadedStep } from './designer-canvas';
import { loadDocument, newWorldDocument, type WorldDocument } from '@/utils/world/world-library';

function world(steps: unknown): { document: WorldDocument; loaded: ReturnType<typeof loadDocument> } {
    const document = { ...newWorldDocument('w'), steps };
    return { document, loaded: loadDocument(document, 'w') };
}

describe('designer canvas blocks', () => {
    it('pairs every stored block with what the player sees; broken ones get none', () => {
        const { document, loaded } = world([
            {
                id: 'one',
                label: 'One',
                blocks: [
                    { type: 'text', body: 'First' },
                    { type: 'text' },
                    'junk',
                    { type: 'text', body: 'First' },
                    { type: 'text', body: 'Last' }
                ]
            }
        ]);
        expect(loaded.errors.length).toBeGreaterThan(0);
        const items = canvasBlocks(document, loaded.world, { kind: 'step', index: 0 });
        expect(items.map((item) => item.type)).toEqual(['text', 'text', null, 'text', 'text']);
        expect(items.map((item) => item.block !== null)).toEqual([true, false, false, true, true]);
        expect(items[4].block).toMatchObject({ body: 'Last' });
        expect(items[1].raw).toEqual({ type: 'text' });
    });

    it('keeps a block whose payload target or payloads are bad, and every block after it', () => {
        const blocks = [
            { type: 'choice', source: 'lists.backgrounds', bind: 'background', payloadTarget: 'background.wises' },
            { type: 'text', body: 'Wises' },
            { type: 'text-list', count: 3, bind: 'background.wises' }
        ];
        // Old-style object payloads don't fit a text list, so only the Choice's payload write is dropped.
        const lists = {
            backgrounds: {
                items: [{ id: 'farmer', label: 'Farmer', payload: { 'background.wises': ['a', 'b', 'c'] } }]
            }
        };
        for (const target of ['background.wises', 'nowhere']) {
            blocks[0].payloadTarget = target;
            const document = { ...newWorldDocument('w'), lists, steps: [{ id: 'one', label: 'One', blocks }] };
            const loaded = loadDocument(document, 'w');
            expect(loaded.errors.map((error) => error.path)).toContain('steps[0].blocks[0].payloadTarget');
            const items = canvasBlocks(document, loaded.world, { kind: 'step', index: 0 });
            expect(items.map((item) => item.block !== null)).toEqual([true, true, true]);
            expect(items[0].block).not.toHaveProperty('payloadTarget');
        }
    });

    it('keeps a block that loses a broken suggestion or one of several sources', () => {
        const { document, loaded } = world([
            {
                id: 'one',
                label: 'One',
                blocks: [
                    { type: 'choice', source: ['paths', 'lists.gone'], bind: 'pick' },
                    { type: 'text-field', label: 'Name', bind: 'name', suggestion: { type: 'list', lists: ['gone'] } },
                    { type: 'text', body: 'Last' }
                ]
            }
        ]);
        expect(loaded.errors.length).toBeGreaterThan(0);
        const items = canvasBlocks(document, loaded.world, { kind: 'step', index: 0 });
        expect(items.map((item) => item.block !== null)).toEqual([true, true, true]);
        expect(items[0].block).toMatchObject({ source: ['paths'] });
    });

    it('finds no loaded step for a step the lenient world drops or a later step with a taken id', () => {
        const { document, loaded } = world([
            { id: 'a', label: 'A', blocks: [] },
            { id: 'a', label: 'Again', blocks: [{ type: 'text', body: 'x' }] },
            { id: 'Bad Id', label: 'Bad', blocks: [] }
        ]);
        expect(loadedStep(document, loaded.world, 0)?.label).toBe('A');
        expect(loadedStep(document, loaded.world, 1)).toBeNull();
        expect(loadedStep(document, loaded.world, 2)).toBeNull();
        expect(canvasBlocks(document, loaded.world, { kind: 'step', index: 1 }).map((item) => item.block)).toEqual([
            null
        ]);
        expect(canvasBlocks(document, loaded.world, { kind: 'step', index: 9 })).toEqual([]);
    });

    it('pairs the blocks inside a frame and numbers frames by position', () => {
        const { document, loaded } = world([
            {
                id: 'one',
                label: 'One',
                blocks: [
                    { type: 'frame', style: 'plain', blocks: [{ type: 'text', body: 'In' }, { type: 'text' }] },
                    { type: 'text', body: 'Out' },
                    { type: 'frame', style: 'glass', blocks: [] }
                ]
            }
        ]);
        const items = canvasBlocks(document, loaded.world, { kind: 'step', index: 0 });
        expect(items[0].block).toMatchObject({ type: 'frame', blocks: [{ body: 'In' }] });
        expect(items[0].children?.map((child) => [child.path, child.block !== null])).toEqual([
            [[0, 0], true],
            [[0, 1], false]
        ]);
        expect(canvasBlockAt(items, [0, 0])?.block).toMatchObject({ body: 'In' });
        expect(canvasBlockAt(items, [1, 0])).toBeNull();
        expect([[0], [2]].map((path) => frameNumber(items, path))).toEqual([1, 2]);
    });

    it('pairs frames inside frames and numbers them in page order', () => {
        const { document, loaded } = world([
            {
                id: 'one',
                label: 'One',
                blocks: [
                    {
                        type: 'frame',
                        style: 'none',
                        layout: 'horizontal',
                        blocks: [
                            { type: 'frame', blocks: [{ type: 'text', body: 'Deep' }, { type: 'nope' }] },
                            { type: 'text', body: 'Side' }
                        ]
                    },
                    { type: 'frame', blocks: [{ type: 'frame', blocks: [{ type: 'frame', blocks: [] }] }] }
                ]
            }
        ]);
        const items = canvasBlocks(document, loaded.world, { kind: 'step', index: 0 });
        expect(canvasBlockAt(items, [0, 0, 0])?.block).toMatchObject({ body: 'Deep' });
        expect(canvasBlockAt(items, [0, 0, 1])?.block).toBeNull();
        expect(canvasBlockAt(items, [0, 1])?.block).toMatchObject({ body: 'Side' });
        expect(canvasBlockAt(items, [1, 0, 0])?.block).toMatchObject({ type: 'frame', blocks: [] });
        expect(frameNumber(items, [0, 0])).toBe(2);
        expect(frameNumber(items, [1, 0, 0])).toBe(5);
    });
});
