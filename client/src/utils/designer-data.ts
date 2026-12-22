import { hasTalentPage, rawItemId, rawItemName, rawItems, rawTalentCore } from './designer-catalog';
import { v4 as uuid } from 'uuid';
import type { WorldDocument } from './world-library';

/**
 * Pure helpers for the World Designer's Data mode: the draft's paths, core talents, talents and lists as one list
 * the left panel filters (one category at a time) and searches.
 */

/** The first item of a list the designer adds. World content, not app text. */
export const NEW_LIST_ITEM = 'new item';

/** The Data categories. Talents are one category; core talents are listed first, then a rule, then the rest. */
export const DATA_KINDS = ['path', 'talent', 'list'] as const;
export type DataKind = (typeof DATA_KINDS)[number];

/**
 * One item of the Data list, with its id ('' for a path or talent without one). Paths and talents carry their
 * place in the draft; lists are keyed by id.
 */
export type DataItem =
    | { kind: 'path'; key: string; index: number; id: string; name: string; tags: string[] }
    | {
          kind: 'talent';
          key: string;
          index: number;
          id: string;
          name: string;
          core: boolean;
          page: boolean;
          tags: string[];
      }
    | { kind: 'list'; key: string; id: string; name: string; tags: string[] };

function record(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/** The draft's lists as stored: whatever `lists` holds when it is an object, else none. */
export function rawLists(document: WorldDocument): Record<string, unknown> {
    return record(document.lists) ?? {};
}

/** What the designer shows for a stored list: its label, else its id. */
export function rawListName(id: string, list: unknown): string {
    const label = record(list)?.label;
    return typeof label === 'string' && label.trim() ? label : id;
}

/** The strings of a stored `tags` value; anything else gives none. */
export function rawTags(item: unknown): string[] {
    const tags = record(item)?.tags;
    return Array.isArray(tags) ? tags.filter((tag): tag is string => typeof tag === 'string' && !!tag) : [];
}

/** Every tag used in the draft by paths, talents and lists, each once, sorted. For suggestions only. */
export function allTags(document: WorldDocument): string[] {
    const stored = [
        ...rawItems(document, 'paths'),
        ...rawItems(document, 'talents'),
        ...Object.values(rawLists(document))
    ];
    return [...new Set(stored.flatMap(rawTags))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

/** Every path, then every talent (core or not), then every list of the draft, each in stored order. */
export function dataItems(document: WorldDocument): DataItem[] {
    const paths = rawItems(document, 'paths').map((raw, index): DataItem => ({
        kind: 'path',
        key: `path-${index}`,
        index,
        id: rawItemId(raw),
        name: rawItemName(raw),
        tags: rawTags(raw)
    }));
    const talents = rawItems(document, 'talents').map((raw, index): DataItem => ({
        kind: 'talent',
        key: `talent-${index}`,
        index,
        id: rawItemId(raw),
        name: rawItemName(raw),
        core: rawTalentCore(raw),
        page: hasTalentPage(raw),
        tags: rawTags(raw)
    }));
    const lists = Object.entries(rawLists(document)).map(([id, raw]): DataItem => ({
        kind: 'list',
        key: `list-${id}`,
        id,
        name: rawListName(id, raw),
        tags: rawTags(raw)
    }));
    return [...paths, ...talents, ...lists];
}

/** Whether an item is a core talent. */
export function isCoreItem(item: DataItem): boolean {
    return item.kind === 'talent' && item.core;
}

/** The items of one kind, sorted by name (any case); talents list the core ones first, each group by name. */
export function sortedDataItems(items: readonly DataItem[], filter: DataKind): DataItem[] {
    const byName = (a: DataItem, b: DataItem) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    const kept = items.filter((item) => item.kind === filter);
    if (filter !== 'talent') return kept.sort(byName);
    return [...kept.filter(isCoreItem).sort(byName), ...kept.filter((item) => !isCoreItem(item)).sort(byName)];
}

/** The items of one kind whose name, id or a tag holds `query` (any case, spaces around it ignored), in list order. */
export function filterDataItems(items: readonly DataItem[], filter: DataKind, query: string): DataItem[] {
    const needle = query.trim().toLowerCase();
    const has = (text: string) => text.toLowerCase().includes(needle);
    return sortedDataItems(items, filter).filter(
        (item) => !needle || has(item.name) || has(item.id) || item.tags.some(has)
    );
}

/** Adds a list labeled `name` (its id: a uuid) with one item. Returns the new document and the list's id. */
export function addList(document: WorldDocument, name: string): { document: WorldDocument; id: string } {
    const lists = rawLists(document);
    const id = uuid();
    const list = { label: name.trim(), items: [NEW_LIST_ITEM] };
    return { document: { ...document, lists: { ...lists, [id]: list } }, id };
}

/** Sets a list's label (its id stays). A list that isn't an object, or isn't there, is left alone. */
export function setListLabel(document: WorldDocument, id: string, label: string): WorldDocument {
    const lists = rawLists(document);
    const list = record(lists[id]);
    if (!list) return document;
    return { ...document, lists: { ...lists, [id]: { ...list, label } } };
}

/** Sets a list's tags (an empty list removes the key). A list that isn't an object is left alone. */
export function setListTags(document: WorldDocument, id: string, tags: string[]): WorldDocument {
    const lists = rawLists(document);
    const list = record(lists[id]);
    if (!list) return document;
    const { tags: _old, ...rest } = list;
    return { ...document, lists: { ...lists, [id]: tags.length ? { ...rest, tags } : rest } };
}

/** Stored names new Data gets, before `uniqueName` numbers them. Plain English: they go into the World JSON. */
export const UNTITLED_DATA: Record<DataKind, string> = {
    path: 'Untitled Path',
    talent: 'Untitled Talent',
    list: 'Untitled List'
};

/** The names of the draft's items of `kind`, leaving out the item at `except` (a path's or talent's place, a list's id). */
export function dataNames(document: WorldDocument, kind: DataKind, except?: number | string): string[] {
    return dataItems(document)
        .filter((item) => item.kind === kind && (item.kind === 'list' ? item.id : item.index) !== except)
        .map((item) => item.name);
}

/** Whether a Data item is the one a selection points at (a path or talent by place, a list by id). */
export function isSelectedData(
    item: DataItem,
    selection: { kind: string; index?: number; id?: string } | null
): boolean {
    if (!selection) return false;
    if (item.kind === 'list') return selection.kind === 'list' && selection.id === item.id;
    if (item.kind === 'path') return selection.kind === 'path' && selection.index === item.index;
    return selection.kind === 'talent' && selection.index === item.index;
}

/** The draft without list `id`. References to it stay; the Problems panel flags them. */
export function removeList(document: WorldDocument, id: string): WorldDocument {
    const lists = rawLists(document);
    if (!(id in lists)) return document;
    const { [id]: _gone, ...rest } = lists;
    return { ...document, lists: rest };
}
