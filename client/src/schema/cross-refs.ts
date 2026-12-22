import { getBlockType } from '@/blocks/registry';
import type { RefSite } from '@/blocks/block-type';
import { suggestionListIssues } from '@/blocks/suggestion';
import { formatJsonPath, type JsonPathSegment } from '@/utils/json-path';
import { markupVariables } from '@/utils/markup';
import { variableProblem } from '@/utils/text-variables';
import { PATHS_SOURCE, LIST_PREFIX } from './primitives';
import type { ValidationError } from './result';
import { indexBinds, walkBlocks } from './world-index';
import type { World } from './world';

/** A cross-reference problem, its path kept as segments so the lenient loader can find what to skip. */
export interface CrossRefIssue {
    path: JsonPathSegment[];
    message: string;
}

/** Checks the links zod can't: unique ids and binds, and every reference pointing at something real. */
export function checkCrossRefs(world: World): ValidationError[] {
    return crossRefIssues(world).map(({ path, message }) => ({ path: formatJsonPath(path), message }));
}

/** Like `checkCrossRefs`, with each path as segments. */
export function crossRefIssues(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    const fail = (path: JsonPathSegment[], message: string) => errors.push({ path, message });

    const unique = (kind: string, items: { id: string; path: JsonPathSegment[] }[]) => {
        const seen = new Set<string>();
        for (const { id, path } of items) {
            if (seen.has(id)) fail(path, `Duplicate ${kind} id "${id}"`);
            seen.add(id);
        }
    };
    unique(
        'step',
        world.steps.map((step, i) => ({ id: step.id, path: ['steps', i, 'id'] }))
    );
    unique(
        'path',
        world.paths.map((path, i) => ({ id: path.id, path: ['paths', i, 'id'] }))
    );
    unique(
        'talent',
        world.talents.map((talent, i) => ({ id: talent.id, path: ['talents', i, 'id'] }))
    );

    const sites = [...walkBlocks(world)].map((site) => ({
        ...site,
        refs: getBlockType(site.block.type)?.refs(site.block) ?? {}
    }));

    const binds = new Set<string>();
    for (const { refs, path } of sites) {
        if (!refs.bind) continue;
        if (binds.has(refs.bind)) fail([...path, 'bind'], `Another block already binds "${refs.bind}"`);
        binds.add(refs.bind);
    }

    const listExists = (ref: string) => ref.startsWith(LIST_PREFIX) && ref.slice(LIST_PREFIX.length) in world.lists;
    const check = (
        path: JsonPathSegment[],
        list: RefSite[] | undefined,
        ok: (ref: string) => boolean,
        what: string
    ) => {
        for (const { key, ref } of list ?? []) if (!ok(ref)) fail([...path, ...key], `"${ref}" is not ${what}`);
    };
    for (const { refs, path } of sites) {
        check(
            path,
            refs.sources,
            (ref) => (ref.startsWith(LIST_PREFIX) ? listExists(ref) : ref === PATHS_SOURCE || binds.has(ref)),
            'an existing list or bind'
        );
        check(path, refs.lists, listExists, 'an existing list');
        check(path, refs.binds, (ref) => binds.has(ref), 'an existing bind');
    }
    for (const { block, path } of sites)
        if ('suggestion' in block) errors.push(...suggestionListIssues(block.suggestion, world.lists, path));

    errors.push(...checkTextVariables(world));
    errors.push(...checkPathTalents(world));
    errors.push(...checkPrerequisites(world));
    errors.push(...checkPayloads(world));
    return errors;
}

/**
 * Every `{{bind.path}}` in a Text block's body must name a bind (or a part of one, like `stats.brawn`), or it
 * would show nothing. Brace text that isn't shaped like a path is plain text, not a variable, so it isn't checked.
 */
function checkTextVariables(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    const binds = indexBinds(world);
    for (const { block, path } of walkBlocks(world)) {
        if (block.type !== 'text') continue;
        for (const variable of new Set(markupVariables(block.body))) {
            const message = variableProblem(world, variable, binds);
            if (message) errors.push({ path: [...path, 'body'], message });
        }
    }
    return errors;
}

/**
 * A path's `coreTalent` must name an existing talent marked core, and its `talents` existing talents that are not
 * core (a core talent is given through `coreTalent`, never picked).
 */
function checkPathTalents(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    // The first talent of each id: a duplicate id is its own problem.
    const talents = new Map([...world.talents].reverse().map((talent) => [talent.id, talent]));
    world.paths.forEach((path, i) => {
        const core = talents.get(path.coreTalent);
        if (!core)
            errors.push({
                path: ['paths', i, 'coreTalent'],
                message: `"${path.coreTalent}" is not an existing talent`
            });
        else if (!core.core)
            errors.push({ path: ['paths', i, 'coreTalent'], message: `"${path.coreTalent}" is not a core talent` });
        path.talents?.forEach((id, t) => {
            const talent = talents.get(id);
            if (!talent)
                errors.push({ path: ['paths', i, 'talents', t], message: `"${id}" is not an existing talent` });
            else if (talent.core)
                errors.push({
                    path: ['paths', i, 'talents', t],
                    message: `"${id}" is a core talent; name it as a path's core talent instead`
                });
        });
    });
    return errors;
}

/** Prerequisites must name an existing path, talent, or a tag some path or talent gives; a talent can't need itself. */
function checkPrerequisites(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    const pathIds = new Set(world.paths.map((path) => path.id));
    const talentIds = new Set(world.talents.map((talent) => talent.id));
    const tags = new Set([...world.paths, ...world.talents].flatMap((item) => item.tags ?? []));
    world.talents.forEach((talent, i) => {
        talent.prerequisites?.forEach((rule, r) => {
            const fail = (key: string, message: string) =>
                errors.push({ path: ['talents', i, 'prerequisites', r, key], message });
            if (rule.kind === 'path' && !pathIds.has(rule.path)) fail('path', `"${rule.path}" is not an existing path`);
            if (rule.kind === 'talent' && !talentIds.has(rule.talent))
                fail('talent', `"${rule.talent}" is not an existing talent`);
            if (rule.kind === 'talent' && rule.talent === talent.id)
                fail('talent', `Talent "${talent.id}" can't have itself as a prerequisite`);
            if (rule.kind === 'tag' && !tags.has(rule.tag))
                fail('tag', `No path or talent gives the tag "${rule.tag}"`);
        });
    });
    return errors;
}

/** Option payloads must write to existing binds, with values those blocks accept. */
function checkPayloads(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    const binds = indexBinds(world);
    for (const [listId, list] of Object.entries(world.lists)) {
        list.items.forEach((entry, e) => {
            if (typeof entry === 'string' || !entry.payload) return;
            for (const [bind, value] of Object.entries(entry.payload)) {
                const path = ['lists', listId, 'items', e, 'payload', bind];
                const site = binds.get(bind);
                if (!site) {
                    errors.push({ path, message: `"${bind}" is not an existing bind` });
                    continue;
                }
                const schema = getBlockType(site.block.type)?.value?.(site.block, { world, fields: {} });
                const result = schema?.safeParse(value);
                if (result && !result.success)
                    for (const issue of result.error.issues)
                        errors.push({ path: [...path, ...issue.path.map(segment)], message: issue.message });
            }
        });
    }
    return errors;
}

/** A zod path segment as a JSON path segment (symbols, which worlds never have, become strings). */
function segment(key: PropertyKey): JsonPathSegment {
    return typeof key === 'number' ? key : String(key);
}
