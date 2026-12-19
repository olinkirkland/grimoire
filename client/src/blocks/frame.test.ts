import { loadWorldLeniently } from '@/schema/lenient-world';
import { indexBinds, walkBlocks } from '@/schema/world-index';
import { parseWorld, type World } from '@/schema';
import { formatJsonPath } from '@/utils/json-path';
import { describe, expect, it } from 'vitest';
import { blockSchema, flatBlocks } from './registry';

const name = { type: 'text-field', label: 'Name', bind: 'name' };
const look = { type: 'text-field', label: 'Look', bind: 'look' };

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
    } as World;
}

describe('frame block', () => {
    it('accepts a frame of either style, empty or holding blocks', () => {
        expect(blockSchema.safeParse({ type: 'frame', style: 'plain', blocks: [] }).success).toBe(true);
        expect(blockSchema.safeParse({ type: 'frame', style: 'glass', blocks: [name] }).success).toBe(true);
        expect(blockSchema.safeParse({ type: 'frame', style: 'shiny', blocks: [] }).success).toBe(false);
        expect(blockSchema.safeParse({ type: 'frame', style: 'plain', blocks: [], name: 'Box' }).success).toBe(false);
    });

    it('rejects a frame inside a frame', () => {
        const nested = { type: 'frame', style: 'plain', blocks: [{ type: 'frame', style: 'plain', blocks: [] }] };
        const result = blockSchema.safeParse(nested);
        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.message).toBe("A frame can't hold another frame");
        expect(result.error?.issues[0]?.path).toEqual(['blocks', 0, 'type']);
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
        doc.steps[0].blocks[0].blocks.push({ type: 'frame', style: 'plain', blocks: [] }, { type: 'nope' });
        doc.steps[0].blocks[0].blocks.push({ type: 'choice', label: 'Pick', source: 'lists.none', pick: 1, bind: 'x' });
        const world = loadWorldLeniently(doc, { id: 'x', name: 'X' });
        expect(world.steps[0].blocks[0]).toEqual({ type: 'frame', style: 'plain', blocks: [name, look] });
        expect(world.steps[0].blocks).toHaveLength(2);
    });
});
