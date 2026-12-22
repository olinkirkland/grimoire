import { readItem, storedOrder, type ListKey, type StoredItem } from './storage-util';

/**
 * A store's list with the items of `ids` as they are stored now (changed in another tab): replaced, added in their
 * place, or left out when they are gone. The rest are kept as they are. An item `parse` can't read (it returns null)
 * changes nothing.
 */
export function mergeStored<T extends { id: string }>(
    items: readonly T[],
    list: ListKey,
    ids: readonly string[],
    parse: (item: StoredItem) => T | null
): T[] {
    const merged = [...items];
    let added = false;
    for (const id of ids) {
        const index = merged.findIndex((entry) => entry.id === id);
        const item = readItem(list, id);
        if (!item) {
            if (index !== -1) merged.splice(index, 1);
            continue;
        }
        const value = parse(item);
        if (!value) continue;
        if (index === -1) {
            merged.push(value);
            added = true;
        } else merged[index] = value;
    }
    if (!added) return merged;
    const order = storedOrder(list);
    const place = (entry: T) => order.get(entry.id) ?? Infinity;
    // Not a plain subtraction: two items not stored yet are both at Infinity.
    return merged.sort((a, b) => (place(a) === place(b) ? 0 : place(a) - place(b)));
}
