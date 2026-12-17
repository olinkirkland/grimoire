import type { TalentPickerBlock } from '@/blocks/talent-picker';
import type { Prerequisite, Talent, World } from '@/schema/world';

/** Why a talent can't be added right now. */
export type PickProblem =
    | { reason: 'taken' }
    /** Every pick is made. */
    | { reason: 'full' }
    /** Its own prerequisites that don't hold. */
    | { reason: 'unmet'; rules: Prerequisite[] }
    /** Held talents whose prerequisites would stop holding if it were added. */
    | { reason: 'breaks'; talents: Talent[] };

/** The core talent of a path, if the path has one. */
export function coreTalent(world: World, pathId: string | undefined): Talent | undefined {
    if (!pathId) return undefined;
    return world.talents.find((talent) => talent.path === pathId && talent.core);
}

function talentsById(world: World, ids: readonly string[]): Talent[] {
    return ids.flatMap((id) => world.talents.find((talent) => talent.id === id) ?? []);
}

/**
 * The prerequisites of `talent` that don't hold for a character on `pathId` holding `held` (talent
 * ids, core included). The talent itself never counts towards its own rules, so a talent that gives
 * a tag can still forbid it ("not for spellcasters").
 */
export function unmetPrerequisites(
    talent: Talent,
    world: World,
    pathId: string,
    held: readonly string[]
): Prerequisite[] {
    const others = talentsById(
        world,
        held.filter((id) => id !== talent.id)
    );
    const path = world.paths.find((candidate) => candidate.id === pathId);
    const tags = new Set([...(path?.tags ?? []), ...others.flatMap((other) => other.tags ?? [])]);
    return (talent.prerequisites ?? []).filter((rule) => {
        const met =
            rule.kind === 'path'
                ? rule.path === pathId
                : rule.kind === 'talent'
                  ? others.some((other) => other.id === rule.talent)
                  : tags.has(rule.tag);
        return met === Boolean(rule.not);
    });
}

/** Whether the picker's mode lets `talent` be picked at all on `pathId` (prerequisites aside). */
function inMode(config: TalentPickerBlock, talent: Talent, pathId: string): boolean {
    if (talent.core) return false;
    return config.mode !== 'path-only' || talent.path === pathId;
}

/** Every talent the picker's mode offers. Core talents are never picked. */
export function pickableTalents(config: TalentPickerBlock, world: World, pathId: string): Talent[] {
    return world.talents.filter((talent) => inMode(config, talent, pathId));
}

/** How many picks the player makes, core talent not included. */
export function pickBudget(config: TalentPickerBlock): number {
    return config.picks;
}

const checksPrerequisites = (config: TalentPickerBlock) => config.mode !== 'open';

/**
 * Why `talentId` can't be added next to the talents already picked (core talent not included in
 * `picked`), or null when it can. Prerequisites come before free picks, so a full picker still says
 * which talents could never be taken.
 */
export function pickProblem(
    config: TalentPickerBlock,
    world: World,
    pathId: string,
    picked: readonly string[],
    talentId: string
): PickProblem | null {
    if (picked.includes(talentId)) return { reason: 'taken' };
    const talent = world.talents.find((candidate) => candidate.id === talentId);
    if (!talent || !inMode(config, talent, pathId)) return { reason: 'full' };
    if (checksPrerequisites(config)) {
        const core = coreTalent(world, pathId);
        const held = [...(core ? [core.id] : []), ...picked];
        const rules = unmetPrerequisites(talent, world, pathId, held);
        if (rules.length) return { reason: 'unmet', rules };
        const broken = talentsById(world, picked).filter(
            (other) =>
                unmetPrerequisites(other, world, pathId, held).length === 0 &&
                unmetPrerequisites(other, world, pathId, [...held, talentId]).length > 0
        );
        if (broken.length) return { reason: 'breaks', talents: broken };
    }
    return picked.length >= config.picks ? { reason: 'full' } : null;
}

/** Whether `talentId` can be added next to the talents already picked. */
export function canPick(
    config: TalentPickerBlock,
    world: World,
    pathId: string,
    picked: readonly string[],
    talentId: string
): boolean {
    return pickProblem(config, world, pathId, picked, talentId) === null;
}

/**
 * The picker's value for the current path: that path's core talent first, then the picks still
 * allowed. Core talents, talents the mode doesn't offer, picks past the budget and picks whose
 * prerequisites no longer hold are dropped. Prerequisites may be met by a pick anywhere in the
 * list; when picks clash, the later one goes first.
 */
export function syncTalentPicks(
    config: TalentPickerBlock,
    world: World,
    pathId: string | undefined,
    current: readonly string[]
): string[] {
    const core = coreTalent(world, pathId);
    const coreIds = new Set(world.talents.filter((talent) => talent.core).map((talent) => talent.id));
    const picks = [...new Set(current)].filter((id) => !coreIds.has(id));
    if (!pathId) return picks;
    let kept = talentsById(world, picks)
        .filter((talent) => inMode(config, talent, pathId))
        .map((talent) => talent.id)
        .slice(0, config.picks);
    if (checksPrerequisites(config)) {
        // Dropping one pick can break another's prerequisites, so drop the last failing pick and look again.
        for (;;) {
            const held = [...(core ? [core.id] : []), ...kept];
            const failing = talentsById(world, kept)
                .reverse()
                .find((talent) => unmetPrerequisites(talent, world, pathId, held).length > 0);
            if (!failing) break;
            kept = kept.filter((id) => id !== failing.id);
        }
    }
    return core ? [core.id, ...kept] : kept;
}
