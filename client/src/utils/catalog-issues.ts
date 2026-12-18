import { crossRefIssues } from '@/schema/cross-refs';
import { pathSchema, talentSchema, type Path, type Talent, type World } from '@/schema/world';
import type { BlockIssue } from './block-fields';
import { rawItems } from './designer-catalog';
import { formatJsonPath } from './json-path';
import type { WorldDocument } from './world-library';

/** The problems of each stored path and talent, by its place in the draft's `paths` or `talents`. */
export interface CatalogIssues {
    paths: Map<number, BlockIssue[]>;
    talents: Map<number, BlockIssue[]>;
}

function record(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/** A talent without its page's blocks, which their own forms check, when `blocks` is a list. */
function talentShell(raw: unknown): unknown {
    const item = record(raw);
    if (!item || !Array.isArray(item.blocks)) return raw;
    const { blocks: _blocks, ...rest } = item;
    return rest;
}

function add(map: Map<number, BlockIssue[]>, index: number, path: readonly PropertyKey[], message: string) {
    map.set(index, [...(map.get(index) ?? []), { path: formatJsonPath(path), message }]);
}

/**
 * Every problem of the draft's paths and talents: what each one's own schema finds (a talent's page blocks
 * left out), then the links the schema can't check (duplicate ids, a talent's missing path, a path's core
 * talent count, prerequisites that point at nothing), worked out among the paths and talents that pass their
 * own check. Never throws, whatever the draft holds.
 */
export function catalogIssues(document: WorldDocument): CatalogIssues {
    const issues: CatalogIssues = { paths: new Map(), talents: new Map() };
    const paths: { index: number; value: Path }[] = [];
    const talents: { index: number; value: Talent }[] = [];

    rawItems(document, 'paths').forEach((raw, index) => {
        const result = pathSchema.safeParse(raw);
        if (result.success) paths.push({ index, value: result.data });
        else for (const issue of result.error.issues) add(issues.paths, index, issue.path, issue.message);
    });
    rawItems(document, 'talents').forEach((raw, index) => {
        const result = talentSchema.safeParse(talentShell(raw));
        if (result.success) talents.push({ index, value: result.data });
        else for (const issue of result.error.issues) add(issues.talents, index, issue.path, issue.message);
    });

    const world: World = {
        schemaVersion: 1,
        id: 'draft',
        name: 'Draft',
        tables: {},
        steps: [],
        paths: paths.map((item) => item.value),
        talents: talents.map((item) => item.value)
    };
    for (const { path, message } of crossRefIssues(world)) {
        const [root, at, ...rest] = path;
        if (typeof at !== 'number') continue;
        if (root === 'paths' && paths[at]) add(issues.paths, paths[at].index, rest, message);
        if (root === 'talents' && talents[at]) add(issues.talents, talents[at].index, rest, message);
    }
    return issues;
}
