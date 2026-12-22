import { loadWorldLeniently } from '@/schema/lenient-world';
import { indexBinds, walkBlocks } from '@/schema/world-index';
import { parseWorld, type World } from '@/schema';
import { formatJsonPath } from '@/utils/json-path';
import { describe, expect, it } from 'vitest';
import { MAX_FRAME_DEPTH, type FrameBlock } from './frame';
import { blockSchema, flatBlocks } from './registry';

const name = { type: 'text-field', label: 'Name', bind: 'name' } as const;
const look = { type: 'text-field', label: 'Look', bind: 'look' } as const;

/** A small world: a step with a frame (two fields) and a text, and a talent page with a frame. */
function frameWorld(): World {
    return {
        schemaVersion: 1,
        id: 'frames',
        name: 'Frames',
        lists: {},
        paths: [],
        talents: [
            {
                id: 'tough',
                name: 'Tough',
                core: false,
                text: 'Hard to kill.',
                blocks: [
                    { type: 'frame', style: 'glass', blocks: [{ type: 'text-field', label: 'Scar', bind: 'scar' }] }
                ]
            }
        ],
        steps: [
            {
                id: 'who',
                label: 'Who',
                blocks: [
                    { type: 'frame', style: 'plain', blocks: [name, look] },
                    { type: 'text', body: 'After the frame.' }
                ]
            }
        ]
    } as unknown as World;
}

describe('frame block', () => {
    it('accepts a frame of any style and layout, empty or holding blocks', () => {
        expect(blockSchema.safeParse({ type: 'frame', style: 'plain', blocks: [] }).success).toBe(true);
        expect(blockSchema.safeParse({ type: 'frame', style: 'glass', blocks: [name] }).success).toBe(true);
        expect(blockSchema.safeParse({ type: 'frame', style: 'none', layout: 'horizontal', blocks: [] }).success).toBe(
            true
        );
        expect(blockSchema.safeParse({ type: 'frame', style: 'shiny', blocks: [] }).success).toBe(false);
        expect(blockSchema.safeParse({ type: 'frame', layout: 'diagonal', blocks: [] }).success).toBe(false);
        expect(blockSchema.safeParse({ type: 'frame', style: 'plain', blocks: [], name: 'Box' }).success).toBe(false);
    });

    it('defaults a frame to no panel and a vertical layout', () => {
        expect(blockSchema.parse({ type: 'frame', blocks: [] })).toEqual({
            type: 'frame',
            style: 'none',
            layout: 'vertical',
            blocks: []
        });
    });

    it('nests frames up to the depth limit and flags one past it', () => {
        const nest = (levels: number): unknown =>
            levels === 0 ? name : { type: 'frame', style: 'plain', blocks: [nest(levels - 1)] };
        expect(MAX_FRAME_DEPTH).toBe(3);
        expect(blockSchema.safeParse(nest(3)).success).toBe(true);
        const result = blockSchema.safeParse(nest(4));
        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.message).toBe('Frames nest at most 3 levels deep');
        expect(result.error?.issues[0]?.path).toEqual(['blocks', 0, 'blocks', 0, 'blocks', 0, 'type']);
        const parsed = blockSchema.parse(nest(2));
        expect(parsed).toMatchObject({ layout: 'vertical', blocks: [{ type: 'frame', layout: 'vertical' }] });
    });

    it('validates a world with frames in steps and on talent pages', () => {
        const result = parseWorld(frameWorld());
        expect(result.ok ? [] : result.errors).toEqual([]);
    });

    it('reports a problem inside a frame at its nested path', () => {
        const world = frameWorld();
        world.steps[0].blocks[1] = { type: 'text-field', label: 'Again', bind: 'look' };
        const result = parseWorld(world);
        expect(result.ok).toBe(false);
        expect(result.ok ? [] : result.errors.map((error) => error.path)).toContain('steps[0].blocks[1].bind');

        const inner = structuredClone(frameWorld()) as unknown as { steps: { blocks: { blocks: unknown[] }[] }[] };
        inner.steps[0].blocks[0].blocks[1] = { type: 'text-field', label: 3, bind: 'look' };
        const broken = parseWorld(inner);
        expect(broken.ok ? [] : broken.errors.map((error) => error.path)).toContain(
            'steps[0].blocks[0].blocks[1].label'
        );
    });

    it('walks the blocks inside frames, with their paths', () => {
        const paths = [...walkBlocks(frameWorld())].map((site) => formatJsonPath(site.path));
        expect(paths).toEqual([
            'steps[0].blocks[0]',
            'steps[0].blocks[0].blocks[0]',
            'steps[0].blocks[0].blocks[1]',
            'steps[0].blocks[1]',
            'talents[0].blocks[0]',
            'talents[0].blocks[0].blocks[0]'
        ]);
        expect([...indexBinds(frameWorld()).keys()]).toEqual(['name', 'look', 'scar']);
        expect(flatBlocks(frameWorld().steps[0].blocks).map((block) => block.type)).toEqual([
            'text-field',
            'text-field',
            'text'
        ]);
    });

    it('leaves out only the broken block inside a frame when loading leniently', () => {
        const doc = structuredClone(frameWorld()) as unknown as { steps: { blocks: { blocks: unknown[] }[] }[] };
        doc.steps[0].blocks[0].blocks.push({ type: 'nope' });
        doc.steps[0].blocks[0].blocks.push({ type: 'choice', source: 'lists.none', pick: 1, bind: 'x' });
        const world = loadWorldLeniently(doc, { id: 'x', name: 'X' });
        expect(world.steps[0].blocks[0]).toEqual({
            type: 'frame',
            style: 'plain',
            layout: 'vertical',
            blocks: [name, look]
        });
        expect(world.steps[0].blocks).toHaveLength(2);
    });

    it('walks, validates and loads frames inside frames', () => {
        const world = frameWorld();
        const inner: FrameBlock = { type: 'frame', style: 'none', layout: 'horizontal', blocks: [look] };
        world.steps[0].blocks = [{ type: 'frame', style: 'plain', layout: 'vertical', blocks: [name, inner] }];
        expect(parseWorld(world).ok).toBe(true);
        expect([...walkBlocks(world)].map((site) => formatJsonPath(site.path)).slice(0, 4)).toEqual([
            'steps[0].blocks[0]',
            'steps[0].blocks[0].blocks[0]',
            'steps[0].blocks[0].blocks[1]',
            'steps[0].blocks[0].blocks[1].blocks[0]'
        ]);
        expect(flatBlocks(world.steps[0].blocks).map((block) => ('label' in block ? block.label : ''))).toEqual([
            'Name',
            'Look'
        ]);
        expect([...indexBinds(world).keys()]).toEqual(['name', 'look', 'scar']);
    });

    it('leaves out a broken block deep inside nested frames, and a frame nested too deep, when loading leniently', () => {
        const doc = structuredClone(frameWorld()) as unknown as { steps: { blocks: unknown[] }[] };
        const tooDeep = { type: 'frame', blocks: [{ type: 'frame', blocks: [{ type: 'frame', blocks: [] }] }] };
        doc.steps[0].blocks = [
            {
                type: 'frame',
                blocks: [
                    {
                        type: 'frame',
                        blocks: [name, { type: 'nope' }, { type: 'choice', source: 'lists.no', pick: 1, bind: 'x' }]
                    },
                    tooDeep
                ]
            }
        ];
        const loaded = loadWorldLeniently(doc, { id: 'x', name: 'X' });
        expect(loaded.steps[0].blocks).toEqual([
            {
                type: 'frame',
                style: 'none',
                layout: 'vertical',
                blocks: [
                    { type: 'frame', style: 'none', layout: 'vertical', blocks: [name] },
                    {
                        type: 'frame',
                        style: 'none',
                        layout: 'vertical',
                        blocks: [{ type: 'frame', style: 'none', layout: 'vertical', blocks: [] }]
                    }
                ]
            }
        ]);
        const strict = parseWorld(doc);
        expect(strict.ok ? [] : strict.errors.map((error) => error.message)).toContain(
            'Frames nest at most 3 levels deep'
        );
    });
});
