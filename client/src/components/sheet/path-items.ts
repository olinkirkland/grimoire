import type Adventurer from '@/adventurer';
import { Path } from '@/path';
import { CORE_TALENT_BY_PATH, getTalentSpec, TALENT_IDS } from '@/talents';

/**
 * The path panel's content as a flat list, so the sheet can cut it between two items when it does not fit on one
 * page: the items up to the cut stay on page 1, the rest continue on page 2.
 */
export type PathItem =
    /** Gray section bar; `label` is a key under `Sheet.Path`. */
    | { kind: 'subhead'; label: string }
    | { kind: 'talent'; id: string; core: boolean }
    /** The adventurer path's own core talent, written by the player. */
    | { kind: 'custom' }
    /** Notes box, plus the path's extra blocks (bard compositions, paladin tenets). */
    | { kind: 'bottom' };

export function buildPathItems(adventurer: Adventurer): PathItem[] {
    const path = adventurer.path ?? '';

    // The adventurer sheet prints a blank core talent box and a blank talents box: fill them with the player's own
    // talent and every talent they chose, whatever its path
    if (path === Path.ADVENTURER)
        return [
            { kind: 'subhead', label: 'core-talent' },
            { kind: 'custom' },
            { kind: 'subhead', label: 'talents' },
            ...adventurer.talents
                .filter((id) => getTalentSpec(id) && !getTalentSpec(id)?.core)
                .map((id): PathItem => ({ kind: 'talent', id, core: false })),
            { kind: 'bottom' }
        ];

    // Only the talents the character has, in registry order, so the freed space goes to larger type
    const core = CORE_TALENT_BY_PATH[path];
    const taken = TALENT_IDS.filter((id) => adventurer.talents.includes(id) && !getTalentSpec(id)?.core);
    return [
        { kind: 'subhead', label: 'core-talent' },
        ...(core ? [{ kind: 'talent', id: core, core: true } as const] : []),
        ...(taken.length > 0
            ? [{ kind: 'subhead', label: path === Path.ARTIFICER ? 'path-gadgets' : 'path-talents' } as const]
            : []),
        ...taken.map((id): PathItem => ({ kind: 'talent', id, core: false })),
        { kind: 'bottom' }
    ];
}

/**
 * How many items fit in `available` px, given each item's height in order. Always at least one, so a single
 * oversized item cannot leave page 1 empty; a subhead never ends a page (it moves on with the item it heads).
 */
export function countFitting(heights: number[], available: number, items?: PathItem[]): number {
    let used = 0;
    let count = 0;
    while (count < heights.length && used + heights[count] <= available + 0.5) used += heights[count++];
    count = Math.max(1, count);
    while (count > 1 && count < heights.length && items?.[count - 1]?.kind === 'subhead') count--;
    return count;
}
