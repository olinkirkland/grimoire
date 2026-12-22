import { dataIdProblem, type DataIdProblem } from './data-id';
import { rawLists } from './designer-data';
import { slugify } from './slug-id';
import type { WorldDocument } from './world-library';

/**
 * Pure helpers for editing a list's items in the World Designer. An item is stored as a plain word (its own id and
 * label) or as an object `{ id, label, description?, payload? }`; a word turns into an object when it gets a
 * description, a payload or an id of its own. Each change returns a new document and leaves the one it was given alone.
 */

/** The label a new item starts with. World content, not app text. */
export const NEW_ITEM_LABEL = 'new item';

/** The fields of an item the editor sets one at a time (its id has its own rules: `setListItemId`). */
export type ListItemField = 'label' | 'description' | 'payload';

/** What the editor shows of one item. */
export interface ListItemFields {
    id: string;
    label: string;
    description?: string;
    /** Any JSON value. */
    payload?: unknown;
}

function record(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/** The stored items of list `id`: whatever `items` holds when it is an array, else none. */
export function rawListItems(document: WorldDocument, id: string): unknown[] {
    const items = record(rawLists(document)[id])?.items;
    return Array.isArray(items) ? (items as unknown[]) : [];
}

/** A stored item's id: the word itself, the object's `id`, else ''. */
export function rawListItemId(item: unknown): string {
    if (typeof item === 'string') return item;
    const id = record(item)?.id;
    return typeof id === 'string' ? id : '';
}

/** A stored item as the editor shows it; anything that isn't a word or an object shows as an empty label. */
export function listItemFields(item: unknown): ListItemFields {
    if (typeof item === 'string') return { id: item, label: item };
    const object = record(item);
    if (!object) return { id: '', label: '' };
    return {
        id: rawListItemId(item),
        label: typeof object.label === 'string' ? object.label : '',
        description: typeof object.description === 'string' ? object.description : undefined,
        payload: object.payload
    };
}

/** Replaces the items of list `id`. A list that isn't an object, or isn't there, is left alone. */
export function setListItems(document: WorldDocument, id: string, items: unknown[]): WorldDocument {
    const lists = rawLists(document);
    const list = record(lists[id]);
    if (!list) return document;
    return { ...document, lists: { ...lists, [id]: { ...list, items } } };
}

/** `base`, or `base 2`, `base 3`… whichever no item of `taken` uses as its id. */
function unusedLabel(base: string, taken: Set<string>): string {
    if (!taken.has(base)) return base;
    let n = 2;
    while (taken.has(`${base} ${n}`)) n++;
    return `${base} ${n}`;
}

/** Appends a new item (a word, `new item` or the next free `new item N`) to list `id`. */
export function addListItem(document: WorldDocument, id: string): WorldDocument {
    const items = rawListItems(document, id);
    const label = unusedLabel(NEW_ITEM_LABEL, new Set(items.map(rawListItemId)));
    return setListItems(document, id, [...items, label]);
}

/** Moves the item at `from` to `to` (both clamped to the list). */
export function moveListItem(document: WorldDocument, id: string, from: number, to: number): WorldDocument {
    const items = [...rawListItems(document, id)];
    if (from < 0 || from >= items.length) return document;
    const target = Math.max(0, Math.min(items.length - 1, to));
    if (target === from) return document;
    const [item] = items.splice(from, 1);
    items.splice(target, 0, item);
    return setListItems(document, id, items);
}

/** Removes the item at `index`. */
export function removeListItem(document: WorldDocument, id: string, index: number): WorldDocument {
    const items = rawListItems(document, id);
    if (index < 0 || index >= items.length) return document;
    return setListItems(
        document,
        id,
        items.filter((_item, i) => i !== index)
    );
}

/** An id for an item labeled `label` that turns into an object: its slug, unused by the other items. */
function objectId(label: string, others: Set<string>): string {
    const base = slugify(label) || 'item';
    if (!others.has(base)) return base;
    let n = 2;
    while (others.has(`${base}-${n}`)) n++;
    return `${base}-${n}`;
}

/**
 * Sets one field of the item at `index`: its `label`, `description` or `payload` (`undefined` removes a description
 * or payload). A word stays a word while it only has a label (its id follows the label); it turns into an object
 * with a slug id when it gets a description or a payload. An object keeps its id.
 */
export function setListItemField(
    document: WorldDocument,
    id: string,
    index: number,
    field: ListItemField,
    value: unknown
): WorldDocument {
    const items = rawListItems(document, id);
    if (index < 0 || index >= items.length) return document;
    const item = items[index];
    let next: unknown;
    if (typeof item === 'string' && field === 'label') next = typeof value === 'string' ? value : '';
    else if (typeof item === 'string' && value === undefined) next = item;
    else {
        const base = record(item) ?? {};
        const others = new Set(items.filter((_other, i) => i !== index).map(rawListItemId));
        const label = typeof item === 'string' ? item : base.label;
        const object: Record<string, unknown> =
            typeof item === 'string' || typeof base.id !== 'string' || !base.id
                ? { id: objectId(typeof label === 'string' ? label : '', others), ...base, label }
                : { ...base };
        if (value === undefined) delete object[field];
        else object[field] = value;
        next = object;
    }
    return setListItems(
        document,
        id,
        items.map((other, i) => (i === index ? next : other))
    );
}

/** What is wrong with an id typed for a list item: an id's usual problems, or a dot (item ids don't nest). */
export type ListItemIdProblem = DataIdProblem | 'dot';

/** The first problem `id` has as the id of the item at `index` of list `listId`, or null when it can be used. */
export function listItemIdProblem(
    document: WorldDocument,
    listId: string,
    index: number,
    id: string
): ListItemIdProblem | null {
    const others = rawListItems(document, listId)
        .filter((_item, i) => i !== index)
        .map(rawListItemId);
    const problem = dataIdProblem(id, others);
    if (problem === 'characters' || problem === 'taken' || problem === 'empty') return problem;
    return id.includes('.') ? 'dot' : problem;
}

/**
 * Gives the item at `index` the id `to` when it can be used (`listItemIdProblem`); otherwise the document is left
 * alone. A word turns into an object that keeps the word as its label.
 */
export function setListItemId(document: WorldDocument, listId: string, index: number, to: string): WorldDocument {
    const items = rawListItems(document, listId);
    if (index < 0 || index >= items.length || listItemIdProblem(document, listId, index, to)) return document;
    const item = items[index];
    if (rawListItemId(item) === to) return document;
    const next = typeof item === 'string' ? { id: to, label: item } : { ...(record(item) ?? {}), id: to };
    return setListItems(
        document,
        listId,
        items.map((other, i) => (i === index ? next : other))
    );
}

/** Where a selected item (by place) is after the item at `from` moves to `to`. */
export function itemPlaceAfterMove(selected: number, from: number, to: number): number {
    if (selected === from) return to;
    if (from < selected && selected <= to) return selected - 1;
    if (to <= selected && selected < from) return selected + 1;
    return selected;
}

/** Where a selected item (by place) is after the item at `removed` goes: undefined when it was that item. */
export function itemPlaceAfterRemove(selected: number, removed: number): number | undefined {
    if (selected === removed) return undefined;
    return selected > removed ? selected - 1 : selected;
}

/** A stored payload as one line of JSON for the table: '' when there is none. */
export function payloadPreview(payload: unknown): string {
    if (payload === undefined) return '';
    try {
        return JSON.stringify(payload) ?? '';
    } catch {
        return '';
    }
}
