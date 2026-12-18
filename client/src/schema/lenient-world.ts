import { blockSchema, type Block } from '@/blocks/registry';
import type { z } from 'zod';
import { crossRefIssues, type CrossRefIssue } from './cross-refs';
import { gameTextSchema, idSchema } from './primitives';
import type { Table, TableEntry } from './table';
import { tableSchema } from './table';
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

function readTalent(input: unknown): Talent | null {
    const item = record(input);
    if (!item) return null;
    // Its blocks and trackers are checked one by one, so one broken block doesn't cost the whole talent.
    const { blocks, trackers, ...rest } = item;
    const shell = talentSchema.safeParse(rest);
    if (!shell.success) return null;
    return {
        ...shell.data,
        ...(blocks !== undefined ? { blocks: valid<Block>(blocks, blockSchema) } : {}),
        ...(trackers !== undefined ? { trackers: valid<Tracker>(trackers, trackerSchema) } : {})
    };
}

function readStep(input: unknown): Step | null {
    const item = record(input);
    const id = idSchema.safeParse(item?.id);
    if (!item || !id.success) return null;
    const label = gameTextSchema.safeParse(item.label);
    return { id: id.data, label: label.success ? label.data : id.data, blocks: valid<Block>(item.blocks, blockSchema) };
}

/**
 * A usable world from any document, valid or not: every step, block, talent, path and table that fails
 * its own check is left out, then whatever still points at something missing is left out too, until the
 * rest holds together. A valid world comes back as it is. The strict `parseWorld` still lists every problem.
 */
export function loadWorldLeniently(input: unknown, fallback: WorldFallback): World {
    const doc = record(input) ?? {};
    const id = idSchema.safeParse(doc.id);
    const name = gameTextSchema.safeParse(doc.name);
    const description = gameTextSchema.safeParse(doc.description);
    const tables: Record<string, Table> = {};
    for (const [key, value] of Object.entries(record(doc.tables) ?? {})) {
        const table = tableSchema.safeParse(value);
        if (idSchema.safeParse(key).success && table.success) tables[key] = table.data;
    }
    const world: World = {
        schemaVersion: 1,
        id: id.success ? id.data : fallback.id,
        name: name.success ? name.data : fallback.name,
        ...(typeof doc.version === 'string' ? { version: doc.version } : {}),
        ...(description.success ? { description: description.data } : {}),
        tables,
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
        const issues = crossRefIssues(current);
        if (!issues.length) return current;
        const next = without(current, issues);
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

/**
 * The world without what each issue points at: a block or tracker when the issue is inside one, a
 * table entry's payload value, one entry of a path's `talents`, else the whole step, talent, path or table.
 */
function without(world: World, issues: CrossRefIssue[]): World {
    const steps = new Set<number>();
    const talents = new Set<number>();
    const paths = new Set<number>();
    const tables = new Set<string>();
    const stepBlocks: IndexSets = new Map();
    const talentBlocks: IndexSets = new Map();
    const talentTrackers: IndexSets = new Map();
    const pathTalents: IndexSets = new Map();
    const payloads: { table: string; entry: number; bind: string }[] = [];

    for (const { path } of issues) {
        const [root, at, key, index, inner, bind] = path;
        if (root === 'steps' && typeof at === 'number') {
            if (key === 'blocks' && typeof index === 'number') mark(stepBlocks, at, index);
            else steps.add(at);
        } else if (root === 'talents' && typeof at === 'number') {
            if (key === 'blocks' && typeof index === 'number') mark(talentBlocks, at, index);
            else if (key === 'trackers' && typeof index === 'number') mark(talentTrackers, at, index);
            else talents.add(at);
        } else if (root === 'paths' && typeof at === 'number') {
            if (key === 'talents' && typeof index === 'number') mark(pathTalents, at, index);
            else paths.add(at);
        } else if (root === 'tables' && typeof at === 'string') {
            if (key === 'entries' && typeof index === 'number' && inner === 'payload' && typeof bind === 'string')
                payloads.push({ table: at, entry: index, bind });
            else tables.add(at);
        }
    }
    const found =
        steps.size +
        talents.size +
        paths.size +
        tables.size +
        stepBlocks.size +
        talentBlocks.size +
        talentTrackers.size +
        pathTalents.size;
    if (!found && !payloads.length) return world;

    const tableMap: Record<string, Table> = {};
    for (const [id, table] of Object.entries(world.tables)) {
        if (tables.has(id)) continue;
        const entries = table.entries.map((entry, e): TableEntry => {
            const drop = payloads.filter((item) => item.table === id && item.entry === e).map((item) => item.bind);
            if (!drop.length || typeof entry === 'string' || !entry.payload) return entry;
            const payload = Object.fromEntries(Object.entries(entry.payload).filter(([key]) => !drop.includes(key)));
            const { payload: _old, ...rest } = entry;
            return Object.keys(payload).length ? { ...rest, payload } : rest;
        });
        tableMap[id] = { ...table, entries };
    }

    return {
        ...world,
        tables: tableMap,
        paths: world.paths.flatMap((path, p) => {
            if (paths.has(p)) return [];
            const gone = pathTalents.get(p);
            return [gone && path.talents ? { ...path, talents: keep(path.talents, gone) } : path];
        }),
        talents: world.talents.flatMap((talent, t) => {
            if (talents.has(t)) return [];
            const blocks = talent.blocks && keep(talent.blocks, talentBlocks.get(t));
            const trackers = talent.trackers && keep(talent.trackers, talentTrackers.get(t));
            return [{ ...talent, ...(blocks ? { blocks } : {}), ...(trackers ? { trackers } : {}) }];
        }),
        steps: world.steps.flatMap((step, s) =>
            steps.has(s) ? [] : [{ ...step, blocks: keep(step.blocks, stepBlocks.get(s)) }]
        )
    };
}
