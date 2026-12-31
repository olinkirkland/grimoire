import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { loadWorldLeniently, parseWorld } from './index';

const fallback = { id: 'fallback-id', name: 'Fallback' };

/** A deep copy of the test world, changed by `edit`. */
function broken(edit: (doc: any) => void): unknown {
    // `any`: the test edits the raw JSON freely, as a half-finished world would be.
    const doc = JSON.parse(JSON.stringify(testWorld)) as any;
    edit(doc);
    return doc;
}

describe('loading a world leniently', () => {
    it('gives back a valid world unchanged', () => {
        const strict = parseWorld(testWorld);
        expect(strict.ok).toBe(true);
        expect(loadWorldLeniently(testWorld, fallback)).toEqual(strict.ok && strict.value);
    });

    it('skips a broken block and keeps the rest of its step and the world', () => {
        const doc = broken((world) => (world.steps[1].blocks[0] = { type: 'nope' }));
        expect(parseWorld(doc).ok).toBe(false);
        const world = loadWorldLeniently(doc, fallback);
        expect(parseWorld(world).ok).toBe(true);
        expect(world.steps).toHaveLength(testWorld.steps.length);
        expect(world.steps[1].blocks.map((block) => block.type)).toEqual(['choice', 'text-field', 'text', 'text-list']);
        expect(world.talents).toHaveLength(testWorld.talents.length);
    });

    it('drops only the suggestion that names a missing list, keeping its block', () => {
        const find = (world: any) =>
            world.steps.flatMap((step: any) => step.blocks).find((block: any) => block.bind === 'heritage.name');
        const doc = broken((world) => {
            delete world.lists['heritage.land'];
        });
        expect(parseWorld(doc).ok).toBe(false);
        const world = loadWorldLeniently(doc, fallback);
        expect(parseWorld(world).ok).toBe(true);
        const block = find(world);
        expect(block.type).toBe('text-field');
        expect('suggestion' in block).toBe(false);
    });

    it("clears only one entry's suggestion when it names a missing list", () => {
        const find = (world: any) =>
            world.steps.flatMap((step: any) => step.blocks).find((block: any) => block.bind === 'personality.features');
        const doc = broken((world) => {
            delete world.lists['look.eyes'];
        });
        expect(parseWorld(doc).ok).toBe(false);
        const world = loadWorldLeniently(doc, fallback);
        expect(parseWorld(world).ok).toBe(true);
        const entries = find(world).suggestion.entries;
        expect(entries[1]).toEqual({ text: find(testWorld).suggestion.entries[1].text, lists: [] });
        expect(entries[0].lists).toEqual(['look.age', 'look.body']);
        expect(entries[2].lists).toEqual(['look.voice', 'look.clothing']);
    });

    it.each([
        ['a target that is not a bind', (world: any) => (world.steps[1].blocks[1].payloadTarget = 'nowhere')],
        ['a payload the target cannot take', (world: any) => (world.lists['story.backgrounds'].items[0].payload = 42)]
    ])('drops only the payload write for %s, keeping the block and the payloads', (_, edit) => {
        const doc = broken(edit);
        expect(parseWorld(doc).ok).toBe(false);
        const world = loadWorldLeniently(doc, fallback);
        expect(parseWorld(world).ok).toBe(true);
        const block = world.steps[1].blocks[1];
        expect(block).toMatchObject({ type: 'choice', bind: 'background' });
        expect(block).not.toHaveProperty('payloadTarget');
        expect(world.lists['story.backgrounds'].items).toHaveLength(testWorld.lists['story.backgrounds'].items.length);
    });

    it('skips a block whose reference points at nothing, and what depended on it', () => {
        const doc = broken((world) => (world.steps[3].blocks[1].source = 'lists.missing'));
        const world = loadWorldLeniently(doc, fallback);
        expect(parseWorld(world).ok).toBe(true);
        // The path choice is gone; the talent picker reads the path, so it goes with it.
        expect(world.steps[3].blocks.map((block) => block.type)).toEqual(['text']);
        expect(world.steps[4].blocks.some((block) => block.type === 'talent-picker')).toBe(false);
        expect(world.steps.map((step) => step.id)).toEqual(testWorld.steps.map((step) => step.id));
    });

    it('drops only the missing source of a block that has several', () => {
        const theorem = (world: any) =>
            world.talents.find((talent: { id: string }) => talent.id === 'mastered-theorem').blocks[0];
        const doc = broken((world) => theorem(world).source.splice(1, 0, 'lists.gone'));
        expect(parseWorld(doc).ok).toBe(false);
        const world = loadWorldLeniently(doc, fallback);
        expect(parseWorld(world).ok).toBe(true);
        expect(theorem(world)).toEqual(theorem(testWorld));
    });

    it('keeps the rest of the world when a removed list is still used', () => {
        const doc = broken((world) => delete world.lists['magic.schools']);
        expect(parseWorld(doc).ok).toBe(false);
        const world = loadWorldLeniently(doc, fallback);
        expect(parseWorld(world).ok).toBe(true);
        expect(world.steps.map((step) => step.id)).toEqual(testWorld.steps.map((step) => step.id));
        expect(world.talents).toHaveLength(testWorld.talents.length);
        expect(world.paths).toHaveLength(testWorld.paths.length);
        const blocks = (doc: any) => doc.talents.flatMap((talent: any) => talent.blocks ?? []).length;
        // The choice reading the list goes; the suggestion naming it loses only the suggestion.
        expect(blocks(world)).toBe(blocks(testWorld) - 1);
    });

    it('drops a path talent that points at nothing, and a duplicate step', () => {
        const doc = broken((world) => {
            world.paths[0].talents.push('nowhere');
            world.steps.push({ ...world.steps[0] });
        });
        const world = loadWorldLeniently(doc, fallback);
        expect(parseWorld(world).ok).toBe(true);
        expect(world.steps).toHaveLength(testWorld.steps.length);
        expect(world.paths[0].talents).toEqual(testWorld.paths[0].talents);
    });

    it('skips a path whose core talent is missing or not a core talent', () => {
        const doc = broken((world) => {
            world.paths[0].coreTalent = 'nowhere';
            world.paths[1].coreTalent = 'bulwark';
        });
        const world = loadWorldLeniently(doc, fallback);
        expect(world.paths).toEqual([]);
        expect(world.talents).toHaveLength(testWorld.talents.length);
    });

    it('keeps one broken block of a talent from costing the whole talent', () => {
        const doc = broken((world) => {
            const talent = world.talents.find((item: { id: string }) => item.id === 'mastered-theorem');
            talent.blocks.push({ type: 'text-field' });
        });
        const world = loadWorldLeniently(doc, fallback);
        expect(world.talents.find((talent) => talent.id === 'mastered-theorem')?.blocks).toHaveLength(1);
    });

    it('turns an empty or unreadable document into an empty world under the fallback id and name', () => {
        for (const input of [{}, null, 'text', []]) {
            const world = loadWorldLeniently(input, fallback);
            expect(world).toEqual({
                schemaVersion: 1,
                id: 'fallback-id',
                name: 'Fallback',
                lists: {},
                paths: [],
                talents: [],
                steps: []
            });
        }
    });

    it('keeps an empty step and gives a step without a label its id as label', () => {
        const world = loadWorldLeniently({ steps: [{ id: 'step-1', blocks: [] }, { label: 'No id' }] }, fallback);
        expect(world.steps).toEqual([{ id: 'step-1', label: 'step-1', blocks: [] }]);
    });
});
