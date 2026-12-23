import { sourceList } from '@/blocks/options';
import { flatBlocks } from '@/blocks/registry';
import { PATHS_SOURCE } from '@/schema/primitives';
import type { Path, Talent, World } from '@/schema/world';

/**
 * Which talents belong to which path. Talents don't name a path: a path names the core talent it is based on
 * (`coreTalent`, which several paths may share) and the other talents tied to it (`talents`).
 */

export function findPath(world: World, pathId: string | undefined): Path | undefined {
    return pathId ? world.paths.find((path) => path.id === pathId) : undefined;
}

/** The core talent of a path, if the path exists and names a talent marked core. */
export function coreTalent(world: World, pathId: string | undefined): Talent | undefined {
    const id = findPath(world, pathId)?.coreTalent;
    return id ? world.talents.find((talent) => talent.id === id && talent.core) : undefined;
}

/** Whether `path` names the talent `talentId`, as its core talent or one of its talents. */
export function pathHasTalent(path: Path, talentId: string): boolean {
    return path.coreTalent === talentId || (path.talents ?? []).includes(talentId);
}

/** Whether the path `pathId` names the talent `talentId`. */
export function isPathTalent(world: World, pathId: string | undefined, talentId: string): boolean {
    const path = findPath(world, pathId);
    return !!path && pathHasTalent(path, talentId);
}

/**
 * The path a talent is shown under: `preferred` (the character's path) when it names the talent, else the first
 * path that does, else none (a talent no path names).
 */
export function talentPath(world: World, talentId: string, preferred?: string): Path | undefined {
    const own = findPath(world, preferred);
    if (own && pathHasTalent(own, talentId)) return own;
    return world.paths.find((path) => pathHasTalent(path, talentId));
}

/**
 * The path the character follows: the answer a talent picker reads its path from, when it is a string. In a world
 * without a talent picker, the answer of the first Choice that offers the paths.
 */
export function characterPathId(world: World, fields: Readonly<Record<string, unknown>>): string | undefined {
    const blocks = world.steps.flatMap((step) => flatBlocks(step.blocks));
    const pickers = blocks.flatMap((block) => (block.type === 'talent-picker' ? [block.pathFrom] : []));
    const choices = blocks.flatMap((block) =>
        block.type === 'choice' && sourceList(block.source).includes(PATHS_SOURCE) ? [block.bind] : []
    );
    for (const bind of pickers.length ? pickers : choices) {
        const value = fields[bind];
        if (typeof value === 'string' && value) return value;
    }
    return undefined;
}
