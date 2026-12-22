import { frameConfig } from '@/blocks/frame';
import { leafBlockSchema, type LeafBlock } from '@/blocks/leaf-blocks';
import { blockSchema, isFrame, type Block } from '@/blocks/registry';
import type { z } from 'zod';
import { isThemeId } from '@/utils/theme';
import { crossRefIssues, type CrossRefIssue } from './cross-refs';
import { gameTextSchema, idSchema } from './primitives';
import type { List, ListItem } from './list';
import { listSchema } from './list';
import { pathSchema, talentSchema, trackerSchema, type Path, type Step, type Talent, type Tracker } from './world';
import type { World } from './world';

/** What a world falls back to when its own id or name can't be used. */
export interface WorldFallback {
    id: string;
    name: string;
}

function record(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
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
 * own, so one broken block inside a frame doesn't cost the whole frame.
 */
function readBlocks(value: unknown): Block[] {
    return list(value).flatMap((input): Block[] => {
        const item = record(input);
        if (item?.type !== 'frame') return valid<Block>([input], blockSchema);
        const shell = frameConfig.safeParse({ ...item, blocks: [] });
        return shell.success ? [{ ...shell.data, blocks: valid<LeafBlock>(item.blocks, leafBlockSchema) }] : [];
    });
}

function readTalent(input: unknown): Talent | null {
    const item = record(input);
    if (!item) return null;
    // Its blocks and trackers are checked one by one, so one broken block doesn't cost the whole talent.
    const { blocks, trackers, ...rest } = item;
    const shell = talentSchema.safeParse(rest);
    if (!shell.success) return null;
    return {
        ...shell.data,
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
        if (idSchema.safeParse(key).success && list.success) lists[key] = list.data;
    }
    const world: World = {
        schemaVersion: 1,
        id: id.success ? id.data : fallback.id,
        name: name.success ? name.data : fallback.name,
        ...(typeof doc.version === 'string' ? { version: doc.version } : {}),
        ...(description.success ? { description: description.data } : {}),
        ...(isThemeId(doc.theme) ? { theme: doc.theme } : {}),
        lists,
        paths: uniqueById(valid<Path>(doc.paths, pathSchema)),
        talents: uniqueById(list(doc.talents).flatMap((item) => readTalent(item) ?? [])),
        steps: uniqueById(list(doc.steps).flatMap((item) => readStep(item) ?? []))
    };
    return pruneBrokenRefs(world);
}

/** Leaves out what cross-references flag, again and again, since leaving one thing out can break another. */
function pruneBrokenRefs(world: World): World {
    let current = world;
    for (let pass = 0; pass < 100; pass++) {
        const found = crossRefIssues(current);
        if (!found.length) return current;
        // A suggestion that names a missing list loses only the suggestion, never its block.
        const issues = found.filter(({ path }) => !path.includes('suggestion'));
        const bare = withoutSuggestions(current, found);
        const next = issues.length ? without(bare, issues) : bare;
        if (next === current) return current;
        current = next;
    }
    return current;
}

/**
 * The world without the suggestions issues point into: an issue inside one entry of a "Different per entry"
 * suggestion clears only that entry's lists and templates (keeping its prompt); any other clears the block's
 * whole `suggestion`. Itself when no issue points into a suggestion.
 */
function withoutSuggestions(world: World, issues: CrossRefIssue[]): World {
    const sites = issues.map(({ path }) => ({ at: path.indexOf('suggestion'), path })).filter(({ at }) => at >= 0);
    if (!sites.length) return world;
    const copy = structuredClone(world) as unknown as Record<string, unknown>;
    for (const { at, path } of sites) {
        let node: unknown = copy;
        for (const segment of path.slice(0, at))
            node = (node as Record<string | number, unknown> | undefined)?.[segment];
        const block = record(node);
        if (!block) continue;
        const entries = record(block.suggestion)?.entries;
        const index = path[at + 2];
        if (
            path[at + 1] === 'entries' &&
            Array.isArray(entries) &&
            typeof index === 'number' &&
            record(entries[index])
        ) {
            const { text } = entries[index] as { text?: string };
            entries[index] = { ...(text !== undefined ? { text } : {}), lists: [] };
        } else delete block.suggestion;
    }
    return copy as unknown as World;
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

/** Blocks inside frames to leave out: by owner index, then by frame index, the inner indexes. */
type InnerSets = Map<number, IndexSets>;

function markInner(map: InnerSets, at: number, frame: number, index: number) {
    const frames = map.get(at) ?? new Map<number, Set<number>>();
    mark(frames, frame, index);
    map.set(at, frames);
}

/** An issue's path inside a frame (`…blocks[b].blocks[i]…`): the frame's and the inner block's index. */
function innerSite(path: readonly unknown[]): { frame: number; index: number } | null {
    const [, , , frame, key, index] = path;
    return typeof frame === 'number' && key === 'blocks' && typeof index === 'number' ? { frame, index } : null;
}

/** An owner's blocks without the ones `gone` names and, inside frames, the ones `inner` names. */
function keepBlocks(blocks: readonly Block[], gone: Set<number> | undefined, inner: IndexSets | undefined): Block[] {
    return blocks.flatMap((block, b) => {
        if (gone?.has(b)) return [];
        const drop = inner?.get(b);
        return [drop && isFrame(block) ? { ...block, blocks: keep(block.blocks, drop) } : block];
    });
}

/**
 * The world without what each issue points at: a block or tracker when the issue is inside one, a
 * list item's payload value, one entry of a path's `talents`, else the whole step, talent, path or list.
 */
function without(world: World, issues: CrossRefIssue[]): World {
    const steps = new Set<number>();
    const talents = new Set<number>();
    const paths = new Set<number>();
    const lists = new Set<string>();
    const stepBlocks: IndexSets = new Map();
    const talentBlocks: IndexSets = new Map();
    const stepInner: InnerSets = new Map();
    const talentInner: InnerSets = new Map();
    const talentTrackers: IndexSets = new Map();
    const pathTalents: IndexSets = new Map();
    const payloads: { list: string; entry: number; bind: string }[] = [];

    for (const { path } of issues) {
        const [root, at, key, index, inner, bind] = path;
        const inside = key === 'blocks' ? innerSite(path) : null;
        if (root === 'steps' && typeof at === 'number') {
            if (inside) markInner(stepInner, at, inside.frame, inside.index);
            else if (key === 'blocks' && typeof index === 'number') mark(stepBlocks, at, index);
            else steps.add(at);
        } else if (root === 'talents' && typeof at === 'number') {
            if (inside) markInner(talentInner, at, inside.frame, inside.index);
            else if (key === 'blocks' && typeof index === 'number') mark(talentBlocks, at, index);
            else if (key === 'trackers' && typeof index === 'number') mark(talentTrackers, at, index);
            else talents.add(at);
        } else if (root === 'paths' && typeof at === 'number') {
            if (key === 'talents' && typeof index === 'number') mark(pathTalents, at, index);
            else paths.add(at);
        } else if (root === 'lists' && typeof at === 'string') {
            if (key === 'items' && typeof index === 'number' && inner === 'payload' && typeof bind === 'string')
                payloads.push({ list: at, entry: index, bind });
            else lists.add(at);
        }
    }
    const found =
        steps.size +
        talents.size +
        paths.size +
        lists.size +
        stepBlocks.size +
        talentBlocks.size +
        stepInner.size +
        talentInner.size +
        talentTrackers.size +
        pathTalents.size;
    if (!found && !payloads.length) return world;

    const listMap: Record<string, List> = {};
    for (const [id, list] of Object.entries(world.lists)) {
        if (lists.has(id)) continue;
        const entries = list.items.map((entry, e): ListItem => {
            const drop = payloads.filter((item) => item.list === id && item.entry === e).map((item) => item.bind);
            if (!drop.length || typeof entry === 'string' || !entry.payload) return entry;
            const payload = Object.fromEntries(Object.entries(entry.payload).filter(([key]) => !drop.includes(key)));
            const { payload: _old, ...rest } = entry;
            return Object.keys(payload).length ? { ...rest, payload } : rest;
        });
        listMap[id] = { ...list, items: entries };
    }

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
            const blocks = talent.blocks && keepBlocks(talent.blocks, talentBlocks.get(t), talentInner.get(t));
            const trackers = talent.trackers && keep(talent.trackers, talentTrackers.get(t));
            return [{ ...talent, ...(blocks ? { blocks } : {}), ...(trackers ? { trackers } : {}) }];
        }),
        steps: world.steps.flatMap((step, s) =>
            steps.has(s) ? [] : [{ ...step, blocks: keepBlocks(step.blocks, stepBlocks.get(s), stepInner.get(s)) }]
        )
    };
}
