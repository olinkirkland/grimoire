import { flatBlocks, type Block } from '@/blocks/registry';
import type { World } from '@/schema/world';
import { record } from '@/utils/record';
import { coreTalent, pickBudget } from './talent-picks';

/** What a block still needs: picks to make or stat points to spend. */
export interface Missing {
    kind: 'picks' | 'points';
    count: number;
}

function stringArray(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function countPicks(value: unknown): number {
    if (typeof value === 'string') return value.trim() ? 1 : 0;
    return stringArray(value).length;
}

function plusMinus(value: unknown): { plus: number; minus: number } {
    const sides = record(value);
    return { plus: stringArray(sides?.plus).length, minus: stringArray(sides?.minus).length };
}

function spentPoints(value: unknown, base: number, statIds: string[]): number {
    // Not `record()`: a list counts too, so a stat with the id `0` reads its first item.
    const ratings = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
    return statIds.reduce((sum, id) => {
        const rating = ratings[id];
        return sum + (typeof rating === 'number' ? rating - base : 0);
    }, 0);
}

/**
 * The picks a block still needs, or null when it needs none. Only picks and stat points count; text
 * inputs and Choice blocks that aren't `required` need nothing.
 */
export function missingFor(block: Block, fields: Readonly<Record<string, unknown>>, world: World): Missing | null {
    let missing: Missing | null = null;
    switch (block.type) {
        case 'choice':
            if (block.required) missing = { kind: 'picks', count: block.pick - countPicks(fields[block.bind]) };
            break;
        case 'path-picker':
            missing = { kind: 'picks', count: 1 - countPicks(fields[block.bind]) };
            break;
        case 'plus-minus': {
            const made = plusMinus(fields[block.bind]);
            missing = { kind: 'picks', count: block.plus - made.plus + (block.minus - made.minus) };
            break;
        }
        case 'stats': {
            const spent = spentPoints(
                fields[block.bind],
                block.base,
                block.stats.map((stat) => stat.id)
            );
            missing = { kind: 'points', count: block.points - spent };
            break;
        }
        case 'talent-picker': {
            const pathValue = fields[block.pathFrom];
            const core = coreTalent(world, typeof pathValue === 'string' ? pathValue : undefined);
            missing = { kind: 'picks', count: (core ? 1 : 0) + pickBudget(block) - countPicks(fields[block.bind]) };
            break;
        }
    }
    return missing && missing.count > 0 ? missing : null;
}

/** Everything a list of blocks (and the blocks inside its frames) still needs, added up by kind. */
export function missingForBlocks(
    blocks: readonly Block[],
    fields: Readonly<Record<string, unknown>>,
    world: World
): Missing[] {
    const totals = { picks: 0, points: 0 };
    for (const block of flatBlocks(blocks)) {
        const missing = missingFor(block, fields, world);
        if (missing) totals[missing.kind] += missing.count;
    }
    return (['picks', 'points'] as const)
        .filter((kind) => totals[kind] > 0)
        .map((kind) => ({ kind, count: totals[kind] }));
}
