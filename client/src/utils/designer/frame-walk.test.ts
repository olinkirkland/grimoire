import type { Block } from '@/blocks/registry';
import type { World } from '@/schema';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { draftRefs } from '@/utils/block-fields';
import { creationPages } from '@/utils/character/creation-pages';
import { missingForBlocks } from '@/utils/character/missing-picks';
import { characterPathId } from '@/utils/character/path-talents';
import { problemTarget } from './problem-target';
import { heldTalentIds } from '@/utils/character/talent-answers';
import { buildSnapshot } from '@/utils/world/world-snapshot';

/** The test world with every step's blocks wrapped in one frame (a text block left outside on the first step). */
function framedWorld(): World {
    const world = structuredClone(testWorld) as World;
    world.steps = world.steps.map((step) => {
        const inside = step.blocks.filter((block) => block.type !== 'frame');
        return { ...step, blocks: [{ type: 'frame', style: 'glass', blocks: inside } as Block] };
    });
    return world;
}

function pickerBind(world: World): string {
    for (const step of world.steps)
        for (const block of step.blocks)
            if (block.type === 'frame')
                for (const inner of block.blocks) if (inner.type === 'talent-picker') return inner.bind;
    throw new Error('fixture changed');
}

function pathBind(world: World): string {
    for (const step of world.steps)
        for (const block of step.blocks)
            if (block.type === 'frame')
                for (const inner of block.blocks) if (inner.type === 'talent-picker') return inner.pathFrom;
    throw new Error('fixture changed');
}

describe('blocks inside frames', () => {
    it('are found by the talent picker walkers: path, held talents and talent pages', () => {
        const world = framedWorld();
        const fields = { [pathBind(world)]: 'wizard', [pickerBind(world)]: ['spellcraft'] };
        expect(characterPathId(world, fields)).toBe('wizard');
        expect(heldTalentIds(world, fields)?.has('spellcraft')).toBe(true);
        expect(creationPages(world, fields).some((page) => page.kind === 'talent' && page.id === 'spellcraft')).toBe(
            true
        );
    });

    it('count towards what a page still needs', () => {
        const world = framedWorld();
        const step = world.steps.find((candidate) =>
            candidate.blocks.some((block) => block.type === 'frame' && block.blocks.some((b) => b.type === 'stats'))
        );
        expect(missingForBlocks(step?.blocks ?? [], {}, world).map((missing) => missing.kind)).toContain('points');
    });

    it('keep their frame in a snapshot, with only the filled blocks', () => {
        const world = framedWorld();
        const bind = pathBind(world);
        const snapshot = buildSnapshot({ fields: { [bind]: 'wizard' } }, world);
        expect(snapshot.steps).toHaveLength(1);
        const [frame] = snapshot.steps[0].blocks;
        expect(frame.type).toBe('frame');
        expect(frame.type === 'frame' && frame.blocks.map((block) => ('bind' in block ? block.bind : null))).toEqual([
            bind
        ]);
        expect(snapshot.paths.map((path) => path.id)).toEqual(['wizard']);
    });

    it('offer their binds to the designer forms', () => {
        const document = {
            steps: [{ blocks: [{ type: 'frame', blocks: [{ type: 'text-field', bind: 'inner' }] }, { bind: 'outer' }] }]
        };
        expect(draftRefs(document).binds).toEqual(['inner', 'outer']);
    });

    it('are problem targets', () => {
        expect(problemTarget('steps[1].blocks[2].blocks[0].bind')).toEqual({ kind: 'step', index: 1, block: [2, 0] });
        expect(problemTarget('talents[0].blocks[1].blocks[3]')).toEqual({
            kind: 'talent-page',
            index: 0,
            block: [1, 3]
        });
        expect(problemTarget('steps[0].blocks[1].blocks[0].blocks[2].label')).toEqual({
            kind: 'step',
            index: 0,
            block: [1, 0, 2]
        });
        expect(problemTarget('steps[1].blocks[2].style')).toEqual({ kind: 'step', index: 1, block: [2] });
    });
});
