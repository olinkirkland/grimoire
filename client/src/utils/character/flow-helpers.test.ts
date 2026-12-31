import { flatBlocks, type Block } from '@/blocks/registry';
import type { TalentPickerBlock } from '@/blocks/talent-picker';
import { parseWorld, type World } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { sourceOptions } from './block-options';
import { validFields } from './character-fields';
import { creationPages } from './creation-pages';
import { missingFor, missingForBlocks } from './missing-picks';
import { canPick, coreTalent, syncTalentPicks } from './talent-picks';

function loadWorld(): World {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.value;
}

const world = loadWorld();
const picker = world.steps
    .flatMap((step) => step.blocks)
    .find((block): block is TalentPickerBlock => block.type === 'talent-picker');
if (!picker) throw new Error('The test world has no talent picker');

describe('sourceOptions', () => {
    it('reads lists and other binds', () => {
        expect(sourceOptions('lists.story.traits', world, {})[0]).toEqual({ id: 'Brave', label: 'Brave' });
        const theorems = sourceOptions('talents.spellcraft.theorems', world, {
            'talents.spellcraft.theorems': ['Slime Wall', '', 'Slime Wall', 'Spirit Gate']
        });
        expect(theorems.map((option) => option.id)).toEqual(['Slime Wall', 'Spirit Gate']);
    });

    it('offers several sources together without repeats', () => {
        const sources = ['talents.spellcraft.theorems', 'talents.arcane-training.theorems'];
        const options = sourceOptions(sources, world, {
            'talents.spellcraft.theorems': ['Slime Wall'],
            'talents.arcane-training.theorems': ['Thorn Aura', 'Slime Wall']
        });
        expect(options.map((option) => option.id)).toEqual(['Slime Wall', 'Thorn Aura']);
    });

    it("carries a list item's description and payload (backgrounds give wises)", () => {
        const [first] = sourceOptions('lists.story.backgrounds', world, {});
        expect(first?.description).toBeTruthy();
        expect(first?.payload).toHaveLength(3);
        const schools = sourceOptions('lists.magic.schools', world, {});
        expect(schools.length).toBeGreaterThan(0);
        expect(schools.every((option) => option.description)).toBe(true);
    });
});

describe('talent picks', () => {
    it('gives the core talent of the path first and drops other cores', () => {
        expect(coreTalent(world, 'wizard')?.id).toBe('spellcraft');
        expect(syncTalentPicks(picker, world, 'wizard', [])).toEqual(['spellcraft']);
        expect(syncTalentPicks(picker, world, 'wizard', ['weapon-mastery', 'bulwark'])).toEqual([
            'spellcraft',
            'bulwark'
        ]);
    });

    it('allows only as many picks as the groups hold', () => {
        expect(canPick(picker, world, 'wizard', [], 'countermagic')).toBe(true);
        expect(canPick(picker, world, 'wizard', ['countermagic'], 'bulwark')).toBe(false);
        expect(canPick(picker, world, 'wizard', [], 'weapon-mastery')).toBe(false);
    });
});

describe('creationPages', () => {
    it('adds pages for chosen talents with blocks right after the talents step', () => {
        const pages = creationPages(world, { 'talents.chosen': ['spellcraft', 'mastered-theorem', 'countermagic'] });
        expect(pages.map((page) => `${page.kind}:${page.id}`)).toEqual([
            'step:heritage',
            'step:background',
            'step:personality',
            'step:path',
            'step:talents',
            'talent:spellcraft',
            'talent:mastered-theorem',
            'step:stats'
        ]);
    });
});

describe('missing picks', () => {
    it('counts open picks and unspent points', () => {
        const stats = world.steps.find((step) => step.id === 'stats');
        expect(missingForBlocks(stats?.blocks ?? [], {}, world)).toEqual([{ kind: 'points', count: 4 }]);
        expect(missingFor(picker, { path: 'fighter' }, world)).toEqual({ kind: 'picks', count: 2 });
        expect(missingFor(picker, { path: 'fighter', 'talents.chosen': ['weapon-mastery', 'bulwark'] }, world)).toBe(
            null
        );
    });

    it('counts the picks of a Choice block only when it is required', () => {
        const choice = { type: 'choice', source: 'lists.story.traits', pick: 2, bind: 'pick' } as const;
        expect(missingFor(choice, {}, world)).toBe(null);
        expect(missingFor({ ...choice, required: true }, {}, world)).toEqual({ kind: 'picks', count: 2 });
        expect(missingFor({ ...choice, required: true }, { pick: ['Brave'] }, world)).toEqual({
            kind: 'picks',
            count: 1
        });
        expect(missingFor({ ...choice, required: true }, { pick: ['Brave', 'Curious'] }, world)).toBe(null);
    });

    it('asks for one path at a Path Picker', () => {
        const paths = { type: 'path-picker', required: true, bind: 'path' } as const;
        expect(missingFor(paths, {}, world)).toEqual({ kind: 'picks', count: 1 });
        expect(missingFor(paths, { path: 'wizard' }, world)).toBe(null);
    });

    it('counts a required image as a pick, and required texts as answers', () => {
        const image = { type: 'image-picker', required: true, bind: 'image' } as const;
        expect(missingFor(image, {}, world)).toEqual({ kind: 'picks', count: 1 });
        const text = { type: 'text-field', label: 'Name', required: true, bind: 'name' } as const;
        expect(missingFor(text, { name: ' ' }, world)).toEqual({ kind: 'answers', count: 1 });
        expect(missingFor(text, { name: 'Ilsa' }, world)).toBe(null);
        // Only the list's own boxes count, not entries added after them.
        const list = { type: 'text-list', count: 3, growable: true, required: true, bind: 'wises' } as const;
        expect(missingFor(list, {}, world)).toEqual({ kind: 'answers', count: 3 });
        expect(missingFor(list, { wises: ['A', '', 'C', 'D'] }, world)).toEqual({ kind: 'answers', count: 1 });
        expect(missingFor(list, { wises: ['A', 'B', 'C', ''] }, world)).toBe(null);
    });

    it('needs nothing from any block that is not required', () => {
        const blocks = world.steps
            .flatMap((step) => flatBlocks(step.blocks))
            .map((block) => ({ ...block, required: undefined }) as Block);
        expect(missingForBlocks(blocks, {}, world)).toEqual([]);
    });

    it('counts required blocks that share a bind once', () => {
        const choice = { type: 'choice', source: 'lists.l', pick: 1, required: true, bind: 'b' } as const;
        const text = { type: 'text-field', label: 'Own', required: true, bind: 'b' } as const;
        const name = { ...text, bind: 'name' };
        expect(missingForBlocks([choice, text, name], {}, world)).toEqual([
            { kind: 'picks', count: 1 },
            { kind: 'answers', count: 1 }
        ]);
        expect(missingForBlocks([choice, text], { b: 'Lamplighter' }, world)).toEqual([]);
    });

    it('gives a path without a core talent no core pick, and still blocks nothing else', () => {
        const noCore = structuredClone(testWorld) as unknown as { paths: Record<string, unknown>[] };
        delete noCore.paths[0].coreTalent;
        const parsed = parseWorld(noCore);
        if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
        const bare = parsed.value;
        expect(coreTalent(bare, 'fighter')).toBeUndefined();
        // Only the budget of picks is open: no core talent is counted, so two picks finish the step.
        expect(missingFor(picker, { path: 'fighter' }, bare)).toEqual({ kind: 'picks', count: 1 });
        expect(missingFor(picker, { path: 'fighter', 'talents.chosen': ['bulwark'] }, bare)).toBe(null);
        expect(syncTalentPicks(picker, bare, 'fighter', ['weapon-mastery', 'bulwark'])).toEqual(['bulwark']);
        expect(canPick(picker, bare, 'fighter', [], 'bulwark')).toBe(true);
    });

    it('reports nothing for a complete character', () => {
        const { fields } = sampleCharacter();
        for (const step of world.steps) expect(missingForBlocks(step.blocks, fields, world), step.id).toEqual([]);
    });
});

describe('validFields', () => {
    it('keeps a valid character whole', () => {
        const { fields } = sampleCharacter();
        expect(validFields(fields, world)).toEqual(fields);
    });

    it('drops answers that went stale', () => {
        const { fields } = sampleCharacter();
        const stale = { ...fields, 'talents.spellcraft.theorems': ['Flaming Claw'], unknown: 'x' };
        const kept = validFields(stale, world);
        expect(kept['talents.mastered-theorem.theorem']).toBeUndefined();
        expect(kept.unknown).toBeUndefined();
        expect(kept['identity.name']).toBe('Ilsa');
    });
});
