import { clampIndex, moveItem, removeAt } from '@/utils/array';
import { dataIdProblem, type DataIdProblem } from './data-id';
import { rawLists } from './designer-data';
import { slugify } from '@/utils/slug-id';
import { nextFreeName } from '@/utils/unique-name';
import { record } from '@/utils/record';
import type { WorldDocument } from '@/utils/world/world-library';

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

/** Appends a new item (a word, `new item` or the next free `new item N`) to list `id`. */
export function addListItem(document: WorldDocument, id: string): WorldDocument {
    const items = rawListItems(document, id);
    const label = nextFreeName(NEW_ITEM_LABEL, items.map(rawListItemId), ' ');
    return setListItems(document, id, [...items, label]);
}

/** Moves the item at `from` to `to` (both clamped to the list). */
export function moveListItem(document: WorldDocument, id: string, from: number, to: number): WorldDocument {
    const items = rawListItems(document, id);
    if (from < 0 || from >= items.length) return document;
    const target = clampIndex(to, items.length);
    if (target === from) return document;
    return setListItems(document, id, moveItem(items, from, target));
}

/** Removes the item at `index`. */
export function removeListItem(document: WorldDocument, id: string, index: number): WorldDocument {
    const items = rawListItems(document, id);
    if (index < 0 || index >= items.length) return document;
    return setListItems(document, id, removeAt(items, index));
}

/** An id for an item labeled `label` that turns into an object: its slug, unused by the other items. */
function objectId(label: string, others: readonly string[]): string {
    return nextFreeName(slugify(label) || 'item', others, '-');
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
        const others = removeAt(items, index).map(rawListItemId);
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
    const others = removeAt(rawListItems(document, listId), index).map(rawListItemId);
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

/** Whether an item has a description worth showing: not blank. */
export function hasDescription(item: ListItemFields): boolean {
    return !!item.description?.trim();
}

/** Whether an item has a payload: any JSON value (even `null` or `0`), only a missing one is none. */
export function hasPayload(item: ListItemFields): boolean {
    return payloadPreview(item.payload) !== '';
}

/** The columns a list's table shows: id and name always, description and payload only when some item has one. */
export function listColumns(items: readonly ListItemFields[]): ('id' | 'name' | 'description' | 'payload')[] {
    const columns: ('id' | 'name' | 'description' | 'payload')[] = ['id', 'name'];
    if (items.some(hasDescription)) columns.push('description');
    if (items.some(hasPayload)) columns.push('payload');
    return columns;
}

/** A dotted id as its words joined by centered dots (`story.backgrounds` → `story · backgrounds`). */
export function idTrail(id: string): string {
    return id.split('.').join(' · ');
}
