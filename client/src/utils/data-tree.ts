import type { DataItem } from './designer-data';

/**
 * The Data list grouped by category: dots in an id put it under category headers (`spells.fire.bolt` sits under
 * `spells`, then `fire`). Each level lists its categories first (by segment), then its items in the order they were
 * given. Ids without dots give a flat list. The rows come out top to bottom, ready to draw; headers are labels only.
 */

export type DataTreeRow =
    | { type: 'header'; key: string; path: string; segment: string; depth: number }
    | { type: 'item'; key: string; item: DataItem; depth: number };

interface Category {
    categories: Map<string, Category>;
    items: DataItem[];
}

const category = (): Category => ({ categories: new Map(), items: [] });

/** The rows for `items` (already sorted and filtered): a header for each category, then what is under it. */
export function dataTreeRows(items: readonly DataItem[]): DataTreeRow[] {
    const root = category();
    for (const item of items) {
        let node = root;
        for (const segment of item.id.split('.').slice(0, -1)) {
            const next = node.categories.get(segment) ?? category();
            node.categories.set(segment, next);
            node = next;
        }
        node.items.push(item);
    }
    const rows: DataTreeRow[] = [];
    const walk = (node: Category, prefix: string, depth: number) => {
        const names = [...node.categories.keys()].sort((a, b) => a.localeCompare(b));
        for (const segment of names) {
            const path = prefix ? `${prefix}.${segment}` : segment;
            rows.push({ type: 'header', key: `header-${path}`, path, segment, depth });
            walk(node.categories.get(segment) as Category, path, depth + 1);
        }
        for (const item of node.items) rows.push({ type: 'item', key: item.key, item, depth });
    };
    walk(root, '', 0);
    return rows;
}
