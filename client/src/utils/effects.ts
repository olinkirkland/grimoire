import type { FieldValue } from '@/schema/character';
import type { World } from '@/schema/world';
import { indexBinds, type BlockSite } from '@/schema/world-index';
import { characterPathId, findPath } from './path-talents';
import { isRecord } from './record';
import { heldTalentIds } from './talent-answers';

/**
 * What the path a character follows and the talents they hold add to their answers. Effects are worked out from
 * the answers each time and never saved: everything that shows an answer reads it through `withEffects`, while the
 * blocks that edit answers (and count their points) keep the player's own.
 */

type Fields = Readonly<Record<string, FieldValue>>;

/** What one path or talent adds to a stat. */
export interface StatBonus {
    amount: number;
    /** The name of the path or talent it comes from. */
    from: string;
}

/** The bonuses of each Stats block that has any, by its bind, then by stat. Effects on a missing stat are skipped. */
function allStatBonuses(
    world: World,
    fields: Fields,
    binds: ReadonlyMap<string, BlockSite>
): Map<string, Map<string, StatBonus[]>> {
    const path = findPath(world, characterPathId(world, fields));
    const held = heldTalentIds(world, fields);
    const sources = [...(path ? [path] : []), ...world.talents.filter((talent) => held?.has(talent.id))];
    const found = new Map<string, Map<string, StatBonus[]>>();
    for (const { name, effects } of sources) {
        for (const { bind, stat, amount } of effects ?? []) {
            const block = binds.get(bind)?.block;
            if (!amount || block?.type !== 'stats' || !block.stats.some(({ id }) => id === stat)) continue;
            const stats = found.get(bind) ?? new Map<string, StatBonus[]>();
            stats.set(stat, [...(stats.get(stat) ?? []), { amount, from: name }]);
            found.set(bind, stats);
        }
    }
    return found;
}

/** The bonuses on the Stats block at `bind`, by stat: the path's first, then the talents' in the world's order. */
export function statBonuses(world: World, fields: Fields, bind: string): Map<string, StatBonus[]> {
    return allStatBonuses(world, fields, indexBinds(world)).get(bind) ?? new Map<string, StatBonus[]>();
}

export function bonusTotal(bonuses: readonly StatBonus[] | undefined): number {
    return (bonuses ?? []).reduce((sum, { amount }) => sum + amount, 0);
}

/**
 * The answers with every effect applied, for showing only: never write them back. A stat the player left alone
 * counts from its block's base. The same object when nothing applies, as on a blank sheet.
 */
export function withEffects(
    world: World,
    fields: Fields,
    binds: ReadonlyMap<string, BlockSite> = indexBinds(world)
): Fields {
    const bonuses = allStatBonuses(world, fields, binds);
    if (!bonuses.size) return fields;
    const totals: Record<string, FieldValue> = { ...fields };
    for (const [bind, stats] of bonuses) {
        const block = binds.get(bind)?.block;
        if (block?.type !== 'stats') continue;
        const stored = fields[bind];
        const ratings = isRecord(stored) ? ({ ...stored } as Record<string, number | undefined>) : {};
        for (const [stat, list] of stats) {
            const rating = ratings[stat];
            ratings[stat] = (typeof rating === 'number' ? rating : block.base) + bonusTotal(list);
        }
        totals[bind] = ratings;
    }
    return totals;
}
