import type { FieldValue } from '@/schema/character';
import type { Effect, World } from '@/schema/world';
import { indexBinds, walkBlocks, type BlockSite } from '@/schema/world-index';
import { characterPathId, findPath } from './path-talents';
import { isRecord } from '@/utils/record';
import { heldTalentIds } from './talent-answers';

/**
 * What the path a character follows and the talents they hold add to their answers. Effects are worked out from
 * the answers each time and never saved: everything that shows an answer reads it through `withEffects`, while the
 * blocks that edit answers (and count their points or entries) keep the player's own.
 */

type Fields = Readonly<Record<string, FieldValue>>;

/** What one path or talent adds to a stat. */
export interface StatBonus {
    amount: number;
    /** The name of the path or talent it comes from. */
    from: string;
}

/** An entry one path or talent adds to a list answer. */
export interface ListEntry {
    text: string;
    /** The name of the path or talent it comes from. */
    from: string;
}

type Binds = ReadonlyMap<string, BlockSite>;

/** Whether the character has the block at `bind`: one of a step, or of a talent they hold. */
function hasBlock(world: World, held: ReadonlySet<string> | null, bind: string): boolean {
    if (!held) return true;
    return [...walkBlocks(world)].some(
        ({ block, path: [root, at] }) =>
            'bind' in block &&
            block.bind === bind &&
            (root !== 'talents' || held.has(world.talents[Number(at)]?.id ?? ''))
    );
}

/**
 * The effects of the character's path, then of their talents in the world's order, each with the name it comes from.
 * Those on the page of a talent the character doesn't hold are left out.
 */
function activeEffects(world: World, fields: Fields): { effect: Effect; from: string }[] {
    const path = findPath(world, characterPathId(world, fields));
    const held = heldTalentIds(world, fields);
    const sources = [...(path ? [path] : []), ...world.talents.filter((talent) => held?.has(talent.id))];
    return sources
        .flatMap(({ name, effects }) => (effects ?? []).map((effect) => ({ effect, from: name })))
        .filter(({ effect }) => hasBlock(world, held, effect.bind));
}

type Active = ReturnType<typeof activeEffects>;

/** The bonuses on the Stats block at `bind`, by stat. Effects on a missing stat are skipped. */
function bonusesAt(active: Active, binds: Binds, bind: string): Map<string, StatBonus[]> {
    const stats = new Map<string, StatBonus[]>();
    const block = binds.get(bind)?.block;
    if (block?.type !== 'stats') return stats;
    for (const { effect, from } of active) {
        if (effect.kind !== 'stat' || effect.bind !== bind || !effect.amount) continue;
        if (!block.stats.some(({ id }) => id === effect.stat)) continue;
        stats.set(effect.stat, [...(stats.get(effect.stat) ?? []), { amount: effect.amount, from }]);
    }
    return stats;
}

/** The entries added to the Input Text List at `bind`. Blank ones are skipped. */
function entriesAt(active: Active, binds: Binds, bind: string): ListEntry[] {
    if (binds.get(bind)?.block.type !== 'text-list') return [];
    return active.flatMap(({ effect, from }) =>
        effect.kind === 'list' && effect.bind === bind
            ? effect.entries.filter((text) => text.trim()).map((text) => ({ text, from }))
            : []
    );
}

/** The bonuses on the Stats block at `bind`, by stat: the path's first, then the talents' in the world's order. */
export function statBonuses(world: World, fields: Fields, bind: string): Map<string, StatBonus[]> {
    return bonusesAt(activeEffects(world, fields), indexBinds(world), bind);
}

/** The entries added to the list at `bind`: the path's first, then the talents' in the world's order. */
export function listEntries(world: World, fields: Fields, bind: string): ListEntry[] {
    return entriesAt(activeEffects(world, fields), indexBinds(world), bind);
}

export function bonusTotal(bonuses: readonly StatBonus[] | undefined): number {
    return (bonuses ?? []).reduce((sum, { amount }) => sum + amount, 0);
}

/**
 * The answers with every effect applied, for showing them, offering them as options and checking picks among those:
 * never write them back. A stat the player left alone counts from its block's base; added entries follow the player's
 * own. The same object when nothing applies, as on a blank sheet.
 */
export function withEffects(world: World, fields: Fields, binds: Binds = indexBinds(world)): Fields {
    const active = activeEffects(world, fields);
    const applied: Record<string, FieldValue> = {};
    for (const bind of new Set(active.map(({ effect }) => effect.bind))) {
        const block = binds.get(bind)?.block;
        const stored = fields[bind];
        const entries = entriesAt(active, binds, bind);
        if (entries.length) applied[bind] = [...(Array.isArray(stored) ? stored : []), ...entries.map((e) => e.text)];
        const bonuses = bonusesAt(active, binds, bind);
        if (block?.type !== 'stats' || !bonuses.size) continue;
        const ratings = isRecord(stored) ? ({ ...stored } as Record<string, number | undefined>) : {};
        for (const [stat, list] of bonuses) {
            const rating = ratings[stat];
            ratings[stat] = (typeof rating === 'number' ? rating : block.base) + bonusTotal(list);
        }
        applied[bind] = ratings;
    }
    return Object.keys(applied).length ? { ...fields, ...applied } : fields;
}
