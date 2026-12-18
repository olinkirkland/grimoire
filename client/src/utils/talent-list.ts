import type { Talent, World } from '@/schema/world';
import { isPathTalent } from './path-talents';
import type { PickProblem } from './talent-picks';

/**
 * The talents behind `ids` as the picker shows them on top: core talents first, then the picks in
 * the order they were made. Ids the world doesn't know are skipped.
 */
export function orderChosen(world: World, ids: readonly string[]): Talent[] {
    const talents = ids.flatMap((id) => world.talents.find((talent) => talent.id === id) ?? []);
    return [...talents.filter((talent) => talent.core), ...talents.filter((talent) => !talent.core)];
}

/**
 * Talents of the list in display order: those the path `pathId` names first, then the others, each in world
 * order.
 */
export function orderByPath(talents: readonly Talent[], world: World, pathId: string): Talent[] {
    const own = (talent: Talent) => isPathTalent(world, pathId, talent.id);
    return [...talents.filter(own), ...talents.filter((talent) => !own(talent))];
}

/**
 * How a row of the talent list looks:
 * - `open`: "+ Add" can be pressed;
 * - `added`: already chosen, a disabled "Added";
 * - `full`: every pick is made, a disabled "+ Add";
 * - `locked`: prerequisites aren't met (or it would break a chosen talent's), so the row is dimmed
 *   and a lock beside the disabled "+ Add" explains why.
 */
export type TalentRowState = 'open' | 'added' | 'full' | 'locked';

export function rowState(problem: PickProblem | null): TalentRowState {
    if (!problem) return 'open';
    if (problem.reason === 'taken') return 'added';
    return problem.reason === 'full' ? 'full' : 'locked';
}
