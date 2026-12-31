import type { Block } from '@/blocks/registry';
import { unknownImages } from '@/blocks/image-picker';
import { getBlockType } from '@/blocks/registry';
import type { RefSite } from '@/blocks/block-type';
import { suggestionListIssues } from '@/blocks/suggestion';
import { formatJsonPath, type JsonPathSegment } from '@/utils/json-path';
import { markupVariables } from '@/utils/markup';
import { variableProblem } from '@/utils/character/text-variables';
import { checkEffects } from './effect-refs';
import { checkPayloadTargets } from './payload-refs';
import { LIST_PREFIX } from './primitives';
import type { ValidationError } from './result';
import { markupTexts } from './markup-texts';
import { checkSheetRefs } from './sheet-refs';
import { canShareBind, indexBinds, walkBlocks } from './world-index';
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

    const binds = new Map<string, Block[]>();
    for (const { refs, path, block } of sites) {
        if (!refs.bind) continue;
        const others = binds.get(refs.bind) ?? [];
        if (others.length > 1 || (others.length === 1 && !canShareBind(others[0], block)))
            fail([...path, 'bind'], `Another block already binds "${refs.bind}"`);
        else binds.set(refs.bind, [...others, block]);
    }

    const listExists = (ref: string) =>
        ref.startsWith(LIST_PREFIX) && Object.prototype.hasOwnProperty.call(world.lists, ref.slice(LIST_PREFIX.length));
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
            (ref) => (ref.startsWith(LIST_PREFIX) ? listExists(ref) : binds.has(ref)),
            'an existing list or bind'
        );
        check(path, refs.lists, listExists, 'an existing list');
        check(path, refs.binds, (ref) => binds.has(ref), 'an existing bind');
    }
    for (const { block, path } of sites)
        if ('suggestion' in block) errors.push(...suggestionListIssues(block.suggestion, world.lists, path));
    for (const { block, path } of sites)
        if (block.type === 'image-picker')
            for (const { index, id } of unknownImages(block.images))
                fail([...path, 'images', index], `"${id}" is not a built-in image`);

    errors.push(...checkTextVariables(world));
    errors.push(...checkPathTalents(world));
    errors.push(...checkPrerequisites(world));
    errors.push(...checkEffects(world));
    errors.push(...checkPayloadTargets(world));
    errors.push(...checkSheetRefs(world));
    return errors;
}

/**
 * Every `{{bind.path}}` in a text that shows markup must name a bind (or a part of one, like `stats.brawn`), or it
 * would show nothing. Brace text that isn't shaped like a path is plain text, not a variable, so it isn't checked.
 */
function checkTextVariables(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    const binds = indexBinds(world);
    for (const { text, path } of markupTexts(world)) {
        for (const variable of new Set(markupVariables(text))) {
            const message = variableProblem(world, variable, binds);
            if (message) errors.push({ path, message });
        }
    }
    return errors;
}

/**
 * A path's `coreTalent`, when it has one, must name an existing talent marked core, and its `talents` existing
 * talents that are not core (a core talent is given through `coreTalent`, never picked).
 */
function checkPathTalents(world: World): CrossRefIssue[] {
    const errors: CrossRefIssue[] = [];
    // The first talent of each id: a duplicate id is its own problem.
    const talents = new Map([...world.talents].reverse().map((talent) => [talent.id, talent]));
    world.paths.forEach((path, i) => {
        if (path.coreTalent !== undefined) {
            const core = talents.get(path.coreTalent);
            if (!core)
                errors.push({
                    path: ['paths', i, 'coreTalent'],
                    message: `"${path.coreTalent}" is not an existing talent`
                });
            else if (!core.core)
                errors.push({ path: ['paths', i, 'coreTalent'], message: `"${path.coreTalent}" is not a core talent` });
        }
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
