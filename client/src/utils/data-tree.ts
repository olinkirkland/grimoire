import type { DataItem } from './designer-data';

/**
 * The Data list as a tree, like a key browser: dots in an id nest it in folders (`spells.fire.bolt` sits in the
 * folder `spells`, then `fire`). Each folder lists its folders first (by segment), then its items in the order they
 * were given. Ids without dots give a flat list. The tree comes out as the rows to draw, top to bottom.
 */

export type DataTreeRow =
    | { type: 'folder'; key: string; path: string; segment: string; depth: number; count: number; open: boolean }
    | { type: 'item'; key: string; item: DataItem; depth: number };

interface Folder {
    folders: Map<string, Folder>;
    items: DataItem[];
    count: number;
}

const folder = (): Folder => ({ folders: new Map(), items: [], count: 0 });

/** The folders an id sits in, outermost first: `a.b.c` → `['a', 'a.b']`. */
export function folderPaths(id: string): string[] {
    const segments = id.split('.');
    return segments.slice(1).map((_segment, index) => segments.slice(0, index + 1).join('.'));
}

/**
 * The rows for `items` (already sorted and filtered): a folder row for each folder, with how many items it holds
 * at any depth, then (when the folder is open) what is inside it. A folder is open unless `closed` names its path;
 * with `openAll` (a search), every folder is open.
 */
export function dataTreeRows(items: readonly DataItem[], closed: ReadonlySet<string>, openAll = false): DataTreeRow[] {
    const root = folder();
    for (const item of items) {
        let node = root;
        node.count++;
        for (const segment of item.id.split('.').slice(0, -1)) {
            const next = node.folders.get(segment) ?? folder();
            node.folders.set(segment, next);
            node = next;
            node.count++;
        }
        node.items.push(item);
    }
    const rows: DataTreeRow[] = [];
    const walk = (node: Folder, prefix: string, depth: number) => {
        const names = [...node.folders.keys()].sort((a, b) => a.localeCompare(b));
        for (const segment of names) {
            const inner = node.folders.get(segment) as Folder;
            const path = prefix ? `${prefix}.${segment}` : segment;
            const open = openAll || !closed.has(path);
            rows.push({ type: 'folder', key: `folder-${path}`, path, segment, depth, count: inner.count, open });
            if (open) walk(inner, path, depth + 1);
        }
        for (const item of node.items) rows.push({ type: 'item', key: item.key, item, depth });
    };
    walk(root, '', 0);
    return rows;
}
