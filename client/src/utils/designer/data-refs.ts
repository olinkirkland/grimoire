import { markupTexts } from '@/schema/markup-texts';
import { LIST_PREFIX } from '@/schema/primitives';
import type { DataKind } from './designer-data';
import { record } from '@/utils/record';
import type { WorldDocument } from '@/utils/world/world-library';

/**
 * Pure helpers for the ids of a draft's paths, talents and lists: how many places use a list, and renaming an id
 * together with every reference to it. They read the document as stored, which may be unfinished, and leave
 * anything of the wrong shape alone. A rename returns a new document; the one it was given is left as it was.
 *
 * What refers to what:
 * - a path: talent prerequisites of kind `path`;
 * - a talent: paths' `coreTalent` and `talents`, prerequisites of kind `talent`, and binds keyed by it
 *   (`talents.<id>.…`: block binds, bind sources, `pathFrom`, `payloadTarget`, effects, `{{…}}` text variables
 *   and the sheet);
 * - a list: option sources (`lists.<id>`), suggestion lists and the `{<id>}` braces of their templates.
 */

type Node = Record<string, unknown>;

function records(value: unknown): Node[] {
    return Array.isArray(value)
        ? value.flatMap((item: unknown): Node[] => {
              const node = record(item);
              return node ? [node] : [];
          })
        : [];
}

/** Every block of the document (step and talent pages, inside frames too) and every talent tracker. */
export function eachBlock(document: Node, visit: (block: Node) => void) {
    const walk = (blocks: unknown) => {
        for (const block of records(blocks)) {
            visit(block);
            if (block.type === 'frame') walk(block.blocks);
        }
    };
    for (const step of records(document.steps)) walk(step.blocks);
    for (const talent of records(document.talents)) {
        walk(talent.blocks);
        walk(talent.trackers);
    }
}

/** Every box of the document's sheet, with its content. */
function eachSheetBox(document: Node, visit: (box: Node, content: Node) => void) {
    for (const page of records(record(document.sheet)?.pages))
        for (const box of records(page.boxes)) visit(box, record(box.content) ?? {});
}

/** A block's suggestion and its per-entry suggestions: each place that names lists and templates. */
function suggestionSources(block: Node): Node[] {
    const suggestion = record(block.suggestion);
    return suggestion ? [suggestion, ...records(suggestion.entries)] : [];
}

function strings(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/**
 * How many places in the document use list `id`: each option source naming `lists.<id>`, and each suggestion (or
 * per-entry suggestion) with the list among its lists.
 */
export function countListReferences(document: WorldDocument, id: string): number {
    let count = 0;
    eachBlock(document, (block) => {
        const sources = typeof block.source === 'string' ? [block.source] : strings(block.source);
        count += sources.filter((source) => source === LIST_PREFIX + id).length;
        count += suggestionSources(block).filter((source) => strings(source.lists).includes(id)).length;
    });
    return count;
}

/** The ids the document's paths or talents have, as stored. */
function idsOf(document: Node, key: 'paths' | 'talents'): string[] {
    return records(document[key]).flatMap((item) => (typeof item.id === 'string' ? [item.id] : []));
}

/**
 * Renames the binds of talent `from`: `talents.<from>` and `talents.<from>.…` become `talents.<to>…`. A bind that
 * also starts with a longer talent id (`talents.<from>.x…` when talent `<from>.x` exists) belongs to that talent and
 * is left alone.
 */
function bindRenamer(from: string, to: string, talentIds: readonly string[]): (bind: string) => string {
    const owns = (bind: string, id: string) => bind === `talents.${id}` || bind.startsWith(`talents.${id}.`);
    const longer = talentIds.filter((id) => id !== from && id.startsWith(`${from}.`));
    return (bind) => {
        if (!owns(bind, from) || longer.some((id) => owns(bind, id))) return bind;
        return `talents.${to}${bind.slice(`talents.${from}`.length)}`;
    };
}

const VARIABLE = /\{\{(\s*)([a-z0-9.-]+)(\s*)\}\}/g;
const SLOT = /\{([^{}]+)\}/g;

/** Renames list `from` to `to` in sources, suggestion lists (and Markov `ticked`) and template braces. */
function renameListRefs(document: Node, from: string, to: string) {
    const source = (ref: unknown) => (ref === LIST_PREFIX + from ? LIST_PREFIX + to : ref);
    eachBlock(document, (block) => {
        if (typeof block.source === 'string') block.source = source(block.source);
        else if (Array.isArray(block.source)) block.source = block.source.map(source);
        for (const suggestion of suggestionSources(block)) {
            if (Array.isArray(suggestion.lists))
                suggestion.lists = suggestion.lists.map((id) => (id === from ? to : id));
            if (Array.isArray(suggestion.ticked))
                suggestion.ticked = suggestion.ticked.map((id) => (id === from ? to : id));
            if (Array.isArray(suggestion.templates))
                suggestion.templates = suggestion.templates.map((template) =>
                    typeof template === 'string'
                        ? template.replace(SLOT, (slot, id: string) => (id.trim() === from ? `{${to}}` : slot))
                        : template
                );
        }
    });
    const lists = record(document.lists);
    if (lists)
        document.lists = Object.fromEntries(Object.entries(lists).map(([id, list]) => [id === from ? to : id, list]));
}

/** Renames talent `from` to `to` in paths, prerequisites and every bind keyed by it. */
function renameTalentRefs(document: Node, from: string, to: string, talentIds: readonly string[]) {
    for (const path of records(document.paths)) {
        if (path.coreTalent === from) path.coreTalent = to;
        if (Array.isArray(path.talents)) path.talents = path.talents.map((id) => (id === from ? to : id));
    }
    renamePrerequisites(document, 'talent', from, to);
    const bind = bindRenamer(from, to, talentIds);
    const variables = (text: string) =>
        text.replace(
            VARIABLE,
            (_match, before: string, path: string, after: string) => `{{${before}${bind(path)}${after}}}`
        );
    const ref = (value: unknown) => (typeof value === 'string' && !value.startsWith(LIST_PREFIX) ? bind(value) : value);
    eachBlock(document, (block) => {
        if (typeof block.bind === 'string') block.bind = bind(block.bind);
        if (typeof block.pathFrom === 'string') block.pathFrom = bind(block.pathFrom);
        if (typeof block.payloadTarget === 'string') block.payloadTarget = bind(block.payloadTarget);
        if (Array.isArray(block.source)) block.source = block.source.map(ref);
        else if (typeof block.source === 'string') block.source = ref(block.source);
    });
    for (const { owner, key, text } of markupTexts(document)) owner[key] = variables(text);
    for (const owner of [...records(document.paths), ...records(document.talents)])
        for (const effect of records(owner.effects))
            if (typeof effect.bind === 'string') effect.bind = bind(effect.bind);
    eachSheetBox(document, (box, content) => {
        if (typeof box.title === 'string') box.title = variables(box.title);
        if (typeof content.bind === 'string') content.bind = bind(content.bind);
        if (typeof content.body === 'string') content.body = variables(content.body);
    });
}

function renamePrerequisites(document: Node, kind: 'path' | 'talent', from: string, to: string) {
    for (const talent of records(document.talents))
        for (const rule of records(talent.prerequisites))
            if (rule.kind === kind && rule[kind] === from) rule[kind] = to;
}

/**
 * Gives the path or talent at `at` (its place), or the list `at` (its id), the id `to`, and updates every reference
 * to its old id. Returns the document unchanged when the item isn't there or the id doesn't change; `to` is not
 * checked here (see `dataIdProblem`).
 */
export function renameDataId(document: WorldDocument, kind: DataKind, at: number | string, to: string): WorldDocument {
    if (kind === 'list') {
        const from = String(at);
        if (from === to || !record(document.lists) || !(from in (document.lists as Node))) return document;
        const copy = structuredClone(document) as Node;
        renameListRefs(copy, from, to);
        return copy as WorldDocument;
    }
    const key = kind === 'path' ? 'paths' : 'talents';
    const item = Array.isArray(document[key]) ? record((document[key] as unknown[])[Number(at)]) : null;
    if (!item || item.id === to) return document;
    const from = typeof item.id === 'string' ? item.id : '';
    const copy = structuredClone(document) as Node;
    const talentIds = idsOf(copy, 'talents');
    (copy[key] as Node[])[Number(at)].id = to;
    if (from && kind === 'path') renamePrerequisites(copy, 'path', from, to);
    if (from && kind === 'talent') renameTalentRefs(copy, from, to, talentIds);
    return copy as WorldDocument;
}

/** The ids taken within one kind: paths' and talents' stored ids (except the item at `except`), or the list ids. */
export function dataIds(document: WorldDocument, kind: DataKind, except?: number | string): string[] {
    if (kind === 'list') return Object.keys(record(document.lists) ?? {}).filter((id) => id !== except);
    const items = document[kind === 'path' ? 'paths' : 'talents'];
    return (Array.isArray(items) ? (items as unknown[]) : []).flatMap((item, index) => {
        const id = record(item)?.id;
        return index !== except && typeof id === 'string' ? [id] : [];
    });
}
