import { rawLists } from './designer-data';
import { slugify } from './slug-id';
import type { WorldDocument } from './world-library';

/**
 * Pure helpers for editing a list's items in the World Designer. An item is stored as a plain word (its own id and
 * label) or as an object `{ id, label, text?, payload? }`; a word turns into an object when it gets text or a
 * payload. Each change returns a new document and leaves the one it was given alone.
 */

/** The label a new item starts with. World content, not app text. */
export const NEW_ITEM_LABEL = 'new item';

/** What the editor shows of one item. */
export interface ListItemFields {
    label: string;
    text?: string;
    payload?: Record<string, unknown>;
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
    if (typeof item === 'string') return { label: item };
    const object = record(item);
    if (!object) return { label: '' };
    return {
        label: typeof object.label === 'string' ? object.label : '',
        text: typeof object.text === 'string' ? object.text : undefined,
        payload: record(object.payload) ?? undefined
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

/** An id for an item labelled `label` that turns into an object: its slug, unused by the other items. */
function objectId(label: string, others: Set<string>): string {
    const base = slugify(label) || 'item';
    if (!others.has(base)) return base;
    let n = 2;
    while (others.has(`${base}-${n}`)) n++;
    return `${base}-${n}`;
}

/**
 * Sets one field of the item at `index`: its `label`, `text` or `payload` (`undefined` removes text or payload).
 * A word stays a word while it only has a label (its id follows the label); it turns into an object with a slug id
 * when it gets text or a payload. An object keeps its id.
 */
export function setListItemField(
    document: WorldDocument,
    id: string,
    index: number,
    field: 'label' | 'text' | 'payload',
    value: string | Record<string, unknown> | undefined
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
