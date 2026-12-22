import type { CrossRefIssue } from './cross-refs';
import type { World } from './world';

/**
 * Small repairs the lenient loader makes before it leaves whole blocks out: a broken suggestion, or a few broken
 * sources of a block that has others, cost only that part of the block.
 */

function record(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/** The object at `path` inside `root`, if there is one. */
function nodeAt(root: unknown, path: readonly (string | number)[]): Record<string, unknown> | null {
    let node: unknown = root;
    for (const segment of path) node = (node as Record<string | number, unknown> | undefined)?.[segment];
    return record(node);
}

/**
 * The world without the suggestions issues point into: an issue inside one entry of a "Different per entry"
 * suggestion clears only that entry's lists and templates (keeping its prompt); any other clears the block's
 * whole `suggestion`. Itself when no issue points into a suggestion.
 */
export function withoutSuggestions(world: World, issues: CrossRefIssue[]): World {
    const sites = issues.map(({ path }) => ({ at: path.indexOf('suggestion'), path })).filter(({ at }) => at >= 0);
    if (!sites.length) return world;
    const copy = structuredClone(world) as unknown as Record<string, unknown>;
    for (const { at, path } of sites) {
        const block = nodeAt(copy, path.slice(0, at));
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

/**
 * The world without the entries of a block's `source` list that issues point at (`…source[i]`), when the block
 * keeps at least one; `rest` holds every other issue, for the loader to deal with (leaving the block out when all
 * its sources, or its only one, are missing).
 */
export function withoutBrokenSources(world: World, issues: CrossRefIssue[]): { world: World; rest: CrossRefIssue[] } {
    const sites = new Map<string, { block: (string | number)[]; gone: Set<number>; issues: CrossRefIssue[] }>();
    for (const issue of issues) {
        const index = issue.path[issue.path.length - 1];
        if (issue.path[issue.path.length - 2] !== 'source' || typeof index !== 'number') continue;
        const block = issue.path.slice(0, -2);
        const key = JSON.stringify(block);
        const site = sites.get(key) ?? { block, gone: new Set<number>(), issues: [] };
        site.gone.add(index);
        site.issues.push(issue);
        sites.set(key, site);
    }
    const handled = new Set<CrossRefIssue>();
    let copy: Record<string, unknown> | null = null;
    for (const { block, gone, issues: own } of sites.values()) {
        const source = nodeAt(world, block)?.source;
        if (!Array.isArray(source) || gone.size >= source.length) continue;
        copy ??= structuredClone(world) as unknown as Record<string, unknown>;
        const target = nodeAt(copy, block);
        if (target) target.source = source.filter((_ref, index) => !gone.has(index));
        own.forEach((issue) => handled.add(issue));
    }
    return {
        world: copy ? (copy as unknown as World) : world,
        rest: issues.filter((issue) => !handled.has(issue))
    };
}

/**
 * The world without the `payloadTarget` of each block an issue points at (`…payloadTarget`): a missing target or a
 * payload it can't take costs only the payload write, never the block. `rest` holds every other issue.
 */
export function withoutPayloadTargets(world: World, issues: CrossRefIssue[]): { world: World; rest: CrossRefIssue[] } {
    const own = (issue: CrossRefIssue) => issue.path[issue.path.length - 1] === 'payloadTarget';
    const sites = issues.filter(own);
    if (!sites.length) return { world, rest: issues };
    const copy = structuredClone(world) as unknown as Record<string, unknown>;
    for (const { path } of sites) {
        const block = nodeAt(copy, path.slice(0, -1));
        if (block) delete block.payloadTarget;
    }
    return { world: copy as unknown as World, rest: issues.filter((issue) => !own(issue)) };
}
