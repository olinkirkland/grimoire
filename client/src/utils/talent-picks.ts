import type { TalentPickerBlock } from '@/blocks/talent-picker';
import type { Talent, World } from '@/schema/world';

type Scope = TalentPickerBlock['picks'][number]['scopes'][number];

/** The core talent of a path, if the path has one. */
export function coreTalent(world: World, pathId: string | undefined): Talent | undefined {
    if (!pathId) return undefined;
    return world.talents.find((talent) => talent.path === pathId && talent.core);
}

function inScope(talent: Talent, scope: Scope, pathId: string): boolean {
    if (talent.core) return false;
    if (scope === 'own-path') return talent.path === pathId;
    if (scope === 'other-paths') return talent.path !== pathId;
    return true;
}

/** Every talent at least one pick group could take. Core talents are never picked. */
export function pickableTalents(config: TalentPickerBlock, world: World, pathId: string): Talent[] {
    return world.talents.filter((talent) =>
        config.picks.some((pick) => pick.scopes.some((scope) => inScope(talent, scope, pathId)))
    );
}

/** How many picks the player makes, core talent not included. */
export function pickBudget(config: TalentPickerBlock): number {
    return config.picks.reduce((sum, pick) => sum + pick.count, 0);
}

/**
 * Places picked talents into pick groups, first fit in order, and returns each group's free slots.
 * Talents no group accepts are returned as `unplaced`.
 */
export function placePicks(
    config: TalentPickerBlock,
    world: World,
    pathId: string,
    picked: readonly string[]
): { free: number[]; unplaced: string[] } {
    const free = config.picks.map((pick) => pick.count);
    const unplaced: string[] = [];
    for (const id of picked) {
        const talent = world.talents.find((candidate) => candidate.id === id);
        const group = talent
            ? config.picks.findIndex(
                  (pick, index) => free[index] > 0 && pick.scopes.some((scope) => inScope(talent, scope, pathId))
              )
            : -1;
        if (group === -1) unplaced.push(id);
        else free[group] -= 1;
    }
    return { free, unplaced };
}

/** Whether `talentId` fits a free slot next to the talents already picked. */
export function canPick(
    config: TalentPickerBlock,
    world: World,
    pathId: string,
    picked: readonly string[],
    talentId: string
): boolean {
    if (picked.includes(talentId)) return false;
    const { unplaced } = placePicks(config, world, pathId, [...picked, talentId]);
    return unplaced.length === 0;
}

/**
 * The picker's value for the current path: that path's core talent first, then the picks still
 * allowed. Core talents of other paths and picks that no longer fit are dropped.
 */
export function syncTalentPicks(
    config: TalentPickerBlock,
    world: World,
    pathId: string | undefined,
    current: readonly string[]
): string[] {
    const core = coreTalent(world, pathId);
    const coreIds = new Set(world.talents.filter((talent) => talent.core).map((talent) => talent.id));
    const picks = current.filter((id) => !coreIds.has(id));
    if (!pathId) return picks;
    const kept: string[] = [];
    for (const id of picks) if (canPick(config, world, pathId, kept, id)) kept.push(id);
    return core ? [core.id, ...kept] : kept;
}
