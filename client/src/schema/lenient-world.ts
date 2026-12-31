import { frameConfig, MAX_FRAME_DEPTH } from '@/blocks/frame';
import { leafBlockSchema } from '@/blocks/leaf-blocks';
import { blockSchema, isFrame, type Block } from '@/blocks/registry';
import type { z } from 'zod';
import { record } from '@/utils/record';
import { isThemeId } from '@/utils/ui/theme';
import { crossRefIssues, type CrossRefIssue } from './cross-refs';
import { withoutBrokenEffects } from './effect-refs';
import { readSheet, withoutSheetBoxes } from './lenient-sheet';
import { withoutBrokenSources, withoutPayloadTargets, withoutSuggestions } from './lenient-trim';
import { dataIdSchema, gameTextSchema, idSchema } from './primitives';
import type { List } from './list';
import { listSchema } from './list';
import { effectSchema, pathSchema, talentSchema, trackerSchema } from './world';
import type { Effect, Path, Step, Talent, Tracker } from './world';
import type { World } from './world';

/** What a world falls back to when its own id or name can't be used. */
export interface WorldFallback {
    id: string;
    name: string;
}

function list(value: unknown): unknown[] {
    return Array.isArray(value) ? (value as unknown[]) : [];
}

/** The items of `value` that pass `schema`. */
function valid<T>(value: unknown, schema: z.ZodType<T>): T[] {
    return list(value).flatMap((item) => {
        const result = schema.safeParse(item);
        return result.success ? [result.data] : [];
    });
}

/** The first item of each id. */
function uniqueById<T extends { id: string }>(items: T[]): T[] {
    const seen = new Set<string>();
    return items.filter((item) => !seen.has(item.id) && seen.add(item.id));
}

/**
 * The blocks of `value` that pass their check. A frame is checked without its blocks, then each of those on its
 * own (frames in frames the same way), so one broken block inside a frame doesn't cost the whole frame. A frame
 * nested deeper than `MAX_FRAME_DEPTH` is left out. `depth` is how many frames hold the list.
 */
function readBlocks(value: unknown, depth = 0): Block[] {
    return list(value).flatMap((input): Block[] => {
        const item = record(input);
        if (item?.type !== 'frame') return valid<Block>([input], depth ? leafBlockSchema : blockSchema);
        if (depth >= MAX_FRAME_DEPTH) return [];
        const shell = frameConfig.safeParse({ ...item, blocks: [] });
        return shell.success ? [{ ...shell.data, blocks: readBlocks(item.blocks, depth + 1) }] : [];
    });
}

function readPath(input: unknown): Path | null {
    const item = record(input);
    if (!item) return null;
    // Its effects are checked one by one, so one broken effect doesn't cost the whole path.
    const { effects, ...rest } = item;
    const shell = pathSchema.safeParse(rest);
    if (!shell.success) return null;
    return { ...shell.data, ...(effects !== undefined ? { effects: valid<Effect>(effects, effectSchema) } : {}) };
}

function readTalent(input: unknown): Talent | null {
    const item = record(input);
    if (!item) return null;
    // Its blocks, trackers and effects are checked one by one, so one broken block doesn't cost the whole talent.
    const { blocks, trackers, effects, ...rest } = item;
    const shell = talentSchema.safeParse(rest);
    if (!shell.success) return null;
    return {
        ...shell.data,
        ...(effects !== undefined ? { effects: valid<Effect>(effects, effectSchema) } : {}),
        ...(blocks !== undefined ? { blocks: readBlocks(blocks) } : {}),
        ...(trackers !== undefined ? { trackers: valid<Tracker>(trackers, trackerSchema) } : {})
    };
}

function readStep(input: unknown): Step | null {
    const item = record(input);
    const id = idSchema.safeParse(item?.id);
    if (!item || !id.success) return null;
    const label = gameTextSchema.safeParse(item.label);
    return { id: id.data, label: label.success ? label.data : id.data, blocks: readBlocks(item.blocks) };
}

/**
 * A usable world from any document, valid or not: every step, block, talent, path and list that fails
 * its own check is left out, then whatever still points at something missing is left out too, until the
 * rest holds together. A valid world comes back as it is. The strict `parseWorld` still lists every problem.
 */
export function loadWorldLeniently(input: unknown, fallback: WorldFallback): World {
    const doc = record(input) ?? {};
    const id = idSchema.safeParse(doc.id);
    const name = gameTextSchema.safeParse(doc.name);
    const description = gameTextSchema.safeParse(doc.description);
    const lists: Record<string, List> = {};
    for (const [key, value] of Object.entries(record(doc.lists) ?? {})) {
        const list = listSchema.safeParse(value);
        if (dataIdSchema.safeParse(key).success && list.success) lists[key] = list.data;
    }
    const sheet = readSheet(doc.sheet);
    const world: World = {
        schemaVersion: 1,
        id: id.success ? id.data : fallback.id,
        name: name.success ? name.data : fallback.name,
        ...(typeof doc.version === 'string' ? { version: doc.version } : {}),
        ...(description.success ? { description: description.data } : {}),
        ...(isThemeId(doc.theme) ? { theme: doc.theme } : {}),
        lists,
        paths: uniqueById(list(doc.paths).flatMap((item) => readPath(item) ?? [])),
        talents: uniqueById(list(doc.talents).flatMap((item) => readTalent(item) ?? [])),
        steps: uniqueById(list(doc.steps).flatMap((item) => readStep(item) ?? [])),
        ...(sheet ? { sheet } : {})
    };
    return pruneBrokenRefs(world);
}

/** The texts beside a Text block's body whose only cross-references are their variables. */
const TEXT_KEYS: readonly unknown[] = ['description', 'text', 'growth', 'prompt', 'example'];

/**
 * Issues that cost nothing: an Image Picker ignores image ids it doesn't know, and a description or prompt shows a
 * variable that doesn't exist as an empty answer, so its path, talent, list or block stays.
 */
function isHarmless({ path }: CrossRefIssue): boolean {
    return path.at(-2) === 'images' || TEXT_KEYS.includes(path.at(-1));
}

/** Leaves out what cross-references flag, again and again, since leaving one thing out can break another. */
function pruneBrokenRefs(world: World): World {
    let current = world;
    for (let pass = 0; pass < 100; pass++) {
        const found = crossRefIssues(current).filter((issue) => !isHarmless(issue));
        if (!found.length) return current;
        // A suggestion that names a missing list loses only the suggestion, never its block; a block with several
        // sources loses only the missing ones; a broken payload target loses only the payload write; a path or
        // talent loses only its broken effects; a sheet loses only the boxes that show something missing.
        const effects = withoutBrokenEffects(withoutSheetBoxes(current, found), found);
        const targets = withoutPayloadTargets(effects.world, effects.rest);
        const trimmed = withoutBrokenSources(
            targets.world,
            targets.rest.filter(({ path }) => !path.includes('suggestion'))
        );
        const bare = withoutSuggestions(trimmed.world, targets.rest);
        const issues = trimmed.rest;
        const next = issues.length ? without(bare, issues) : bare;
        if (next === current) return current;
        current = next;
    }
    return current;
}

type IndexSets = Map<number, Set<number>>;

function mark(map: IndexSets, at: number, index: number) {
    const set = map.get(at) ?? new Set<number>();
    set.add(index);
    map.set(at, set);
}

function keep<T>(items: readonly T[], gone: Set<number> | undefined): T[] {
    return gone ? items.filter((_item, index) => !gone.has(index)) : [...items];
}

/** Blocks to leave out, by owner index: each block's place as its indexes joined by dots (`2`, `2.0`, `2.0.1`). */
type BlockSets = Map<number, Set<string>>;

function markBlock(map: BlockSets, at: number, place: number[]) {
    const set = map.get(at) ?? new Set<string>();
    set.add(place.join('.'));
    map.set(at, set);
}

/**
 * The place of the block an issue is inside, from its path past the owner (`blocks[b].blocks[i]…`): the indexes of
 * the deepest block it reaches, or null when it isn't inside a block.
 */
function blockPlace(rest: readonly unknown[]): number[] | null {
    const place: number[] = [];
    for (let i = 0; rest[i] === 'blocks' && typeof rest[i + 1] === 'number'; i += 2) place.push(rest[i + 1] as number);
    return place.length ? place : null;
}

/** An owner's blocks without the ones `gone` names, inside frames too. `prefix` is the place of the list. */
function keepBlocks(blocks: readonly Block[], gone: Set<string> | undefined, prefix = ''): Block[] {
    if (!gone) return [...blocks];
    return blocks.flatMap((block, b) => {
        const place = prefix + String(b);
        if (gone.has(place)) return [];
        return [isFrame(block) ? { ...block, blocks: keepBlocks(block.blocks, gone, `${place}.`) } : block];
    });
}

/**
 * The world without what each issue points at: a block or tracker when the issue is inside one, one entry
 * of a path's `talents`, else the whole step, talent, path or list.
 */
function without(world: World, issues: CrossRefIssue[]): World {
    const steps = new Set<number>();
    const talents = new Set<number>();
    const paths = new Set<number>();
    const lists = new Set<string>();
    const stepBlocks: BlockSets = new Map();
    const talentBlocks: BlockSets = new Map();
    const talentTrackers: IndexSets = new Map();
    const pathTalents: IndexSets = new Map();

    for (const { path } of issues) {
        const [root, at, key, index] = path;
        const place = blockPlace(path.slice(2));
        if (root === 'steps' && typeof at === 'number') {
            if (place) markBlock(stepBlocks, at, place);
            else steps.add(at);
        } else if (root === 'talents' && typeof at === 'number') {
            if (place) markBlock(talentBlocks, at, place);
            else if (key === 'trackers' && typeof index === 'number') mark(talentTrackers, at, index);
            else talents.add(at);
        } else if (root === 'paths' && typeof at === 'number') {
            if (key === 'talents' && typeof index === 'number') mark(pathTalents, at, index);
            else paths.add(at);
        } else if (root === 'lists' && typeof at === 'string') lists.add(at);
    }
    const found =
        steps.size +
        talents.size +
        paths.size +
        lists.size +
        stepBlocks.size +
        talentBlocks.size +
        talentTrackers.size +
        pathTalents.size;
    if (!found) return world;

    const listMap: Record<string, List> = Object.fromEntries(
        Object.entries(world.lists).filter(([id]) => !lists.has(id))
    );

    return {
        ...world,
        lists: listMap,
        paths: world.paths.flatMap((path, p) => {
            if (paths.has(p)) return [];
            const gone = pathTalents.get(p);
            return [gone && path.talents ? { ...path, talents: keep(path.talents, gone) } : path];
        }),
        talents: world.talents.flatMap((talent, t) => {
            if (talents.has(t)) return [];
            const blocks = talent.blocks && keepBlocks(talent.blocks, talentBlocks.get(t));
            const trackers = talent.trackers && keep(talent.trackers, talentTrackers.get(t));
            return [{ ...talent, ...(blocks ? { blocks } : {}), ...(trackers ? { trackers } : {}) }];
        }),
        steps: world.steps.flatMap((step, s) =>
            steps.has(s) ? [] : [{ ...step, blocks: keepBlocks(step.blocks, stepBlocks.get(s)) }]
        )
    };
}
