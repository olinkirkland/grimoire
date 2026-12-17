import { getBlockType } from '@/blocks/registry';
import type { RefSite } from '@/blocks/block-type';
import { formatJsonPath, type JsonPathSegment } from '@/utils/json-path';
import { PATHS_SOURCE, TABLE_PREFIX } from './primitives';
import { zodErrors, type ValidationError } from './result';
import { indexBinds, walkBlocks } from './world-index';
import type { World } from './world';

/** Checks the links zod can't: unique ids and binds, and every reference pointing at something real. */
export function checkCrossRefs(world: World): ValidationError[] {
    const errors: ValidationError[] = [];
    const fail = (path: JsonPathSegment[], message: string) => errors.push({ path: formatJsonPath(path), message });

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
    unique(
        'block',
        sites.flatMap(({ block, path }) => (block.id ? [{ id: block.id, path: [...path, 'id'] }] : []))
    );

    const binds = new Set<string>();
    for (const { refs, path } of sites) {
        if (!refs.bind) continue;
        if (binds.has(refs.bind)) fail([...path, 'bind'], `Another block already binds "${refs.bind}"`);
        binds.add(refs.bind);
    }

    const tableExists = (ref: string) => ref.startsWith(TABLE_PREFIX) && ref.slice(TABLE_PREFIX.length) in world.tables;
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
            (ref) => (ref.startsWith(TABLE_PREFIX) ? tableExists(ref) : ref === PATHS_SOURCE || binds.has(ref)),
            'an existing table or bind'
        );
        check(path, refs.tables, tableExists, 'an existing table');
        check(path, refs.binds, (ref) => binds.has(ref), 'an existing bind');
    }

    const pathIds = new Set(world.paths.map((path) => path.id));
    world.talents.forEach((talent, i) => {
        if (!pathIds.has(talent.path)) fail(['talents', i, 'path'], `"${talent.path}" is not an existing path`);
    });
    world.paths.forEach((path, i) => {
        const cores = world.talents.filter((talent) => talent.path === path.id && talent.core).length;
        if (cores !== 1) fail(['paths', i], `Path "${path.id}" has ${cores} core talents; it needs exactly 1`);
    });

    errors.push(...checkPrerequisites(world));
    errors.push(...checkPayloads(world));
    return errors;
}

/** Prerequisites must name an existing path, talent, or a tag some path or talent gives; a talent can't need itself. */
function checkPrerequisites(world: World): ValidationError[] {
    const errors: ValidationError[] = [];
    const pathIds = new Set(world.paths.map((path) => path.id));
    const talentIds = new Set(world.talents.map((talent) => talent.id));
    const tags = new Set([...world.paths, ...world.talents].flatMap((item) => item.tags ?? []));
    world.talents.forEach((talent, i) => {
        talent.prerequisites?.forEach((rule, r) => {
            const fail = (key: string, message: string) =>
                errors.push({ path: formatJsonPath(['talents', i, 'prerequisites', r, key]), message });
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
function checkPayloads(world: World): ValidationError[] {
    const errors: ValidationError[] = [];
    const binds = indexBinds(world);
    for (const [tableId, table] of Object.entries(world.tables)) {
        table.entries.forEach((entry, e) => {
            if (typeof entry === 'string' || !entry.payload) return;
            for (const [bind, value] of Object.entries(entry.payload)) {
                const path = ['tables', tableId, 'entries', e, 'payload', bind];
                const site = binds.get(bind);
                if (!site) {
                    errors.push({ path: formatJsonPath(path), message: `"${bind}" is not an existing bind` });
                    continue;
                }
                const schema = getBlockType(site.block.type)?.value?.(site.block, { world, fields: {} });
                const result = schema?.safeParse(value);
                if (result && !result.success) errors.push(...zodErrors(result.error, path));
            }
        });
    }
    return errors;
}
