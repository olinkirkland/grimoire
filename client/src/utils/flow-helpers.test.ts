import type { TalentPickerBlock } from '@/blocks/talent-picker';
import { parseWorld, type World } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { filterOptions, sourceOptions } from './block-options';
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

describe('sourceOptions and filterOptions', () => {
    it('reads tables, paths and other binds', () => {
        expect(sourceOptions('tables.traits', world, {})[0]).toEqual({ id: 'Brave', label: 'Brave' });
        expect(sourceOptions('paths', world, {}).map((option) => option.label)).toEqual(['Fighter', 'Wizard']);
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

    it('filters by tags, keeping untagged options', () => {
        // The test world no longer tags any options, so this uses its own.
        const backgrounds = [
            { id: 'hunter', label: 'Hunter', tags: ['elves', 'forestfolk'] },
            { id: 'sage', label: 'Sage' },
            { id: 'crafter', label: 'Crafter', tags: ['dwarves'] }
        ];
        const ids = filterOptions(backgrounds, 'elves').map((option) => option.id);
        expect(ids).toEqual(['hunter', 'sage']);
        expect(filterOptions(backgrounds, undefined)).toHaveLength(backgrounds.length);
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
