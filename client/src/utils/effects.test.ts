import { parseWorld, type World } from '@/schema';
import { answerText, sheetContext, sheetStats } from '@/components/sheet/sheet-context';
import type { Effect } from '@/schema/world';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { statBonuses, withEffects } from './effects';

const add = (stat: string, amount: number, bind = 'stats'): Effect => ({ kind: 'stat', bind, stat, amount });

/** The test world with these effects on its Fighter path and on the Fighter's core talent. */
function worldWith(fighter: Effect[], mastery: Effect[] = []): World {
    const doc = structuredClone(testWorld) as unknown as World;
    for (const path of doc.paths) if (path.id === 'fighter') path.effects = fighter;
    for (const talent of doc.talents) if (talent.id === 'weapon-mastery') talent.effects = mastery;
    const parsed = parseWorld(doc);
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    return parsed.value;
}

describe('effects', () => {
    it('adds the bonuses of the path and the held talents, past the maximum', () => {
        const world = worldWith([add('brawn', 1), add('wits', -1)], [add('brawn', 1)]);
        const fields = { path: 'fighter', stats: { brawn: 3, wits: 2 } };
        expect(withEffects(world, fields).stats).toEqual({ brawn: 5, wits: 1 });
        expect(statBonuses(world, fields, 'stats').get('brawn')).toEqual([
            { amount: 1, from: 'Fighter' },
            { amount: 1, from: 'Weapon Mastery' }
        ]);
        // The player's own answers are left as they were.
        expect(fields.stats).toEqual({ brawn: 3, wits: 2 });
    });

    it('drops them with the path, and gives the same answers back when nothing applies', () => {
        const world = worldWith([add('brawn', 1)], [add('wits', 1)]);
        const fields = { path: 'wizard', stats: { brawn: 3 } };
        expect(withEffects(world, fields)).toBe(fields);
        const blank = {};
        expect(withEffects(world, blank)).toBe(blank);
    });

    it('counts a stat the player left alone from the base', () => {
        const world = worldWith([add('brawn', 1)]);
        expect(withEffects(world, { path: 'fighter' }).stats).toEqual({ brawn: 2 });
        expect(withEffects(world, { path: 'fighter', stats: { wits: 3 } }).stats).toEqual({ brawn: 2, wits: 3 });
    });

    it('skips an effect on a missing stat or block, or of nothing', () => {
        const world = worldWith([]);
        world.paths[0].effects = [add('ghost', 1), add('brawn', 1, 'path'), add('brawn', 1, 'nope'), add('brawn', 0)];
        const fields = { path: world.paths[0].id, stats: { brawn: 2 } };
        expect(withEffects(world, fields)).toBe(fields);
    });

    it('follows the path picked in a Choice when the world has no talent picker', () => {
        const world = worldWith([add('brawn', 1)]);
        world.steps = world.steps.map((step) => ({
            ...step,
            blocks: step.blocks.filter((block) => block.type !== 'talent-picker')
        }));
        expect(withEffects(world, { path: 'fighter', stats: { brawn: 1 } }).stats).toEqual({ brawn: 2 });
    });

    it('shows the totals on the sheet and in its text, and leaves a blank sheet blank', () => {
        const world = worldWith([add('brawn', 1)]);
        const context = sheetContext(world, { path: 'fighter', stats: { brawn: 3, agility: 2 } });
        expect(sheetStats(context, 'stats').map(({ value }) => value)).toEqual([4, 2, 1, 1]);
        expect(answerText(context, 'stats.brawn')).toBe('4');
        expect(sheetStats(sheetContext(world), 'stats').every(({ value }) => value === null)).toBe(true);
    });
});
