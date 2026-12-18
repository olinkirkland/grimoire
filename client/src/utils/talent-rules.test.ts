import { getBlockType } from '@/blocks/registry';
import type { TalentMode, TalentPickerBlock } from '@/blocks/talent-picker';
import { parseWorld, type World } from '@/schema';
import type { Prerequisite } from '@/schema/world';
import { indexBinds } from '@/schema/world-index';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { validFields } from './character-fields';
import { canPick, pickableTalents, pickProblem, syncTalentPicks, unmetPrerequisites } from './talent-picks';

/** The test world, optionally changed before it is parsed. */
function loadWorld(change?: (world: World) => void): World {
    const raw = structuredClone(testWorld) as World;
    change?.(raw);
    const result = parseWorld(raw);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.value;
}

function pickerOf(world: World): TalentPickerBlock {
    const picker = world.steps
        .flatMap((step) => step.blocks)
        .find((block): block is TalentPickerBlock => block.type === 'talent-picker');
    if (!picker) throw new Error('fixture changed');
    return picker;
}

/** The test world with its picker's mode and number of picks replaced. */
function withPicker(mode: TalentMode, picks: number, change?: (world: World) => void): World {
    return loadWorld((world) => {
        Object.assign(pickerOf(world), { mode, picks });
        change?.(world);
    });
}

const talent = (world: World, id: string) => {
    const found = world.talents.find((candidate) => candidate.id === id);
    if (!found) throw new Error(`no talent ${id}`);
    return found;
};

const offered = (world: World, pathId: string) =>
    pickableTalents(pickerOf(world), world, pathId).map((candidate) => candidate.id);

describe('talent list modes', () => {
    it('path only: just your own path’s talents, prerequisites still apply', () => {
        const world = withPicker('path-only', 1);
        expect(offered(world, 'fighter')).toContain('bulwark');
        expect(offered(world, 'fighter')).not.toContain('countermagic');
        expect(offered(world, 'fighter')).not.toContain('weapon-mastery');
        expect(canPick(pickerOf(world), world, 'fighter', [], 'countermagic')).toBe(false);
        expect(pickProblem(pickerOf(world), world, 'wizard', [], 'mastered-theorem')).toBeNull();
    });

    it('path only follows the talents a path lists, not where a talent sits', () => {
        const world = withPicker('path-only', 1, (raw) => {
            const [fighter, wizard] = raw.paths;
            fighter.talents = fighter.talents?.filter((id) => id !== 'bulwark');
            wizard.talents = [...(wizard.talents ?? []), 'bulwark'];
        });
        expect(offered(world, 'fighter')).not.toContain('bulwark');
        expect(offered(world, 'wizard')).toContain('bulwark');
    });

    it('gives each path its core talent, one core talent serving several paths', () => {
        const world = withPicker('path-only', 1, (raw) => {
            raw.paths.push({ id: 'knight', name: 'Knight', description: 'Rides.', coreTalent: 'weapon-mastery' });
        });
        expect(syncTalentPicks(pickerOf(world), world, 'knight', [])).toEqual(['weapon-mastery']);
        expect(syncTalentPicks(pickerOf(world), world, 'fighter', [])).toEqual(['weapon-mastery']);
        // The knight lists no talents, so path only offers it none.
        expect(offered(world, 'knight')).toEqual([]);
    });

    it('open: any talent but the cores, prerequisites ignored', () => {
        const world = withPicker('open', 1);
        expect(offered(world, 'fighter')).toContain('countermagic');
        expect(offered(world, 'fighter')).not.toContain('spellcraft');
        expect(canPick(pickerOf(world), world, 'fighter', [], 'mastered-theorem')).toBe(true);
        expect(canPick(pickerOf(world), world, 'wizard', [], 'arcane-training')).toBe(true);
        expect(syncTalentPicks(pickerOf(world), world, 'wizard', ['arcane-training'])).toEqual([
            'spellcraft',
            'arcane-training'
        ]);
    });

    it('open with prerequisites: the test world', () => {
        const world = loadWorld();
        const picker = pickerOf(world);
        expect(picker).toMatchObject({ mode: 'open-with-prerequisites', picks: 1 });
        expect(canPick(picker, world, 'fighter', [], 'countermagic')).toBe(true);
        expect(pickProblem(picker, world, 'fighter', [], 'mastered-theorem')).toEqual({
            reason: 'unmet',
            rules: [{ kind: 'tag', tag: 'spellcaster' }]
        });
    });

    it('keeps no more picks than the picker allows', () => {
        const world = withPicker('open', 1);
        expect(syncTalentPicks(pickerOf(world), world, 'fighter', ['bulwark', 'control'])).toEqual([
            'weapon-mastery',
            'bulwark'
        ]);
        expect(pickProblem(pickerOf(world), world, 'fighter', ['bulwark'], 'control')).toEqual({ reason: 'full' });
    });
});

describe('prerequisites', () => {
    const world = withPicker('open-with-prerequisites', 2);
    const picker = pickerOf(world);

    it('keeps Arcane Training from a Wizard, who already casts, with its own message', () => {
        const problem = pickProblem(picker, world, 'wizard', [], 'arcane-training');
        expect(problem).toEqual({
            reason: 'unmet',
            rules: [
                {
                    kind: 'tag',
                    tag: 'spellcaster',
                    not: true,
                    message: 'Not for spellcasters: you already cast spells.'
                }
            ]
        });
        expect(syncTalentPicks(picker, world, 'wizard', ['arcane-training', 'countermagic'])).toEqual([
            'spellcraft',
            'countermagic'
        ]);
    });

    it('never counts a talent towards its own rules: Arcane Training gives the tag it forbids', () => {
        expect(canPick(picker, world, 'fighter', [], 'arcane-training')).toBe(true);
        expect(unmetPrerequisites(talent(world, 'arcane-training'), world, 'fighter', ['arcane-training'])).toEqual([]);
    });

    it('lets a Wizard take spell boosters, and a Fighter only after Arcane Training', () => {
        expect(canPick(picker, world, 'wizard', [], 'mastered-theorem')).toBe(true);
        expect(canPick(picker, world, 'fighter', [], 'specialty-school')).toBe(false);
        expect(canPick(picker, world, 'fighter', ['arcane-training'], 'specialty-school')).toBe(true);
    });

    it('checks prerequisites before free picks, so a full picker still gives the reason', () => {
        const full = ['bulwark', 'control'];
        expect(pickProblem(picker, world, 'fighter', full, 'mastered-theorem')?.reason).toBe('unmet');
        expect(pickProblem(picker, world, 'fighter', full, 'tactician')?.reason).toBe('full');
    });

    it('won’t add a talent that would break a held one', () => {
        const caster = withPicker('open-with-prerequisites', 2, (raw) => {
            talent(raw, 'bulwark').tags = ['spellcaster'];
        });
        const problem = pickProblem(pickerOf(caster), caster, 'fighter', ['arcane-training'], 'bulwark');
        expect(problem?.reason === 'breaks' && problem.talents.map((held) => held.id)).toEqual(['arcane-training']);
    });

    it('drops a pick whose prerequisite goes, wherever it sits in the list', () => {
        expect(syncTalentPicks(picker, world, 'fighter', ['mastered-theorem', 'arcane-training'])).toEqual([
            'weapon-mastery',
            'mastered-theorem',
            'arcane-training'
        ]);
        expect(syncTalentPicks(picker, world, 'fighter', ['mastered-theorem', 'bulwark'])).toEqual([
            'weapon-mastery',
            'bulwark'
        ]);
    });

    it('reads paths, path tags and talents', () => {
        const rules: Prerequisite[] = [
            { kind: 'path', path: 'wizard' },
            { kind: 'path', path: 'fighter', not: true },
            { kind: 'talent', talent: 'countermagic' },
            { kind: 'tag', tag: 'scholar' }
        ];
        const custom = withPicker('open-with-prerequisites', 2, (raw) => {
            raw.paths[1].tags = ['scholar'];
            talent(raw, 'colleagues').prerequisites = rules;
        });
        const colleagues = talent(custom, 'colleagues');
        expect(unmetPrerequisites(colleagues, custom, 'wizard', ['spellcraft', 'countermagic'])).toEqual([]);
        expect(unmetPrerequisites(colleagues, custom, 'wizard', ['spellcraft'])).toEqual([rules[2]]);
        expect(unmetPrerequisites(colleagues, custom, 'fighter', ['countermagic'])).toEqual([
            rules[0],
            rules[1],
            rules[3]
        ]);
    });
});

describe('Mastered Theorem with Arcane Training', () => {
    const world = withPicker('open-with-prerequisites', 2);
    const fighter = {
        path: 'fighter',
        'talents.chosen': ['weapon-mastery', 'arcane-training', 'mastered-theorem'],
        'talents.arcane-training.theorems': ['Thorn Aura', 'Spirit Gate', 'Slime Wall'],
        'talents.mastered-theorem.theorem': 'Thorn Aura'
    };

    it('offers Arcane Training’s theorems', () => {
        const site = indexBinds(world).get('talents.mastered-theorem.theorem');
        const schema = site && getBlockType(site.block.type)?.value?.(site.block, { world, fields: fighter });
        expect(schema?.safeParse('Thorn Aura').success).toBe(true);
        expect(schema?.safeParse('Flaming Claw').success).toBe(false);
        expect(validFields(fighter, world)).toEqual(fighter);
    });

    it('loses its pick and answer when Arcane Training is dropped', () => {
        const kept = validFields({ ...fighter, 'talents.chosen': ['weapon-mastery', 'mastered-theorem'] }, world);
        expect(kept['talents.mastered-theorem.theorem']).toBeUndefined();
        expect(kept['talents.arcane-training.theorems']).toBeUndefined();
        expect(syncTalentPicks(pickerOf(world), world, 'fighter', ['mastered-theorem'])).toEqual(['weapon-mastery']);
    });
});

describe('prerequisite validation', () => {
    const errorsFor = (change: (world: World) => void) => {
        const raw = structuredClone(testWorld) as World;
        change(raw);
        const result = parseWorld(raw);
        return result.ok ? [] : result.errors;
    };
    const at = (world: World, id: string) => world.talents.findIndex((candidate) => candidate.id === id);

    it('rejects a path, talent or tag nothing in the world has', () => {
        let i = -1;
        const errors = errorsFor((world) => {
            i = at(world, 'mastered-theorem');
            world.talents[i].prerequisites = [
                { kind: 'path', path: 'bard' },
                { kind: 'talent', talent: 'fireball' },
                { kind: 'tag', tag: 'necromancer' },
                { kind: 'tag', tag: 'spellcaster' }
            ];
        });
        expect(errors).toEqual([
            { path: `talents[${i}].prerequisites[0].path`, message: '"bard" is not an existing path' },
            { path: `talents[${i}].prerequisites[1].talent`, message: '"fireball" is not an existing talent' },
            { path: `talents[${i}].prerequisites[2].tag`, message: 'No path or talent gives the tag "necromancer"' }
        ]);
    });

    it('rejects a path whose core talent or talents point at nothing or the wrong kind', () => {
        const errors = errorsFor((world) => {
            world.paths[0].coreTalent = 'bulwark';
            world.paths[0].talents = ['nothing', 'spellcraft'];
            world.paths[1].coreTalent = 'fireball';
        });
        expect(errors).toEqual([
            { path: 'paths[0].coreTalent', message: '"bulwark" is not a core talent' },
            { path: 'paths[0].talents[0]', message: '"nothing" is not an existing talent' },
            {
                path: 'paths[0].talents[1]',
                message: '"spellcraft" is a core talent; name it as a path\'s core talent instead'
            },
            { path: 'paths[1].coreTalent', message: '"fireball" is not an existing talent' }
        ]);
    });

    it('rejects a talent that is its own prerequisite', () => {
        let i = -1;
        const errors = errorsFor((world) => {
            i = at(world, 'bulwark');
            world.talents[i].prerequisites = [{ kind: 'talent', talent: 'bulwark' }];
        });
        expect(errors).toEqual([
            {
                path: `talents[${i}].prerequisites[0].talent`,
                message: 'Talent "bulwark" can\'t have itself as a prerequisite'
            }
        ]);
    });

    it('rejects an unknown rule kind and an unknown picker mode', () => {
        expect(
            errorsFor((world) => {
                world.talents[0].prerequisites = [{ kind: 'level', level: 2 } as unknown as Prerequisite];
            }).length
        ).toBeGreaterThan(0);
        expect(
            errorsFor((world) => {
                Object.assign(pickerOf(world), { mode: 'class-lists' });
            }).length
        ).toBeGreaterThan(0);
    });
});
