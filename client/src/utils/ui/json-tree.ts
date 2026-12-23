import { formatJsonPath, type JsonPathSegment } from '@/utils/json-path';

export type JsonKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null';

/** One visible line of a JSON tree. */
export interface TreeRow {
    /** The node's path in `steps[2].blocks[1]` form; `''` for the root. */
    id: string;
    parentId: string | null;
    /** The key or index under the parent; `null` for the root. */
    key: string | null;
    depth: number;
    kind: JsonKind;
    /** Child count, for objects and arrays. */
    count: number;
    /** Display text for primitives (strings keep their quotes). */
    preview: string;
    expandable: boolean;
    expanded: boolean;
}

export function kindOf(value: unknown): JsonKind {
    if (value === null || value === undefined) return 'null';
    if (Array.isArray(value)) return 'array';
    if (typeof value === 'object') return 'object';
    if (typeof value === 'string') return 'string';
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    return 'null';
}

function children(value: unknown): [JsonPathSegment, unknown][] {
    if (Array.isArray(value)) return value.map((item, index) => [index, item]);
    if (value !== null && typeof value === 'object') return Object.entries(value);
    return [];
}

function preview(value: unknown, kind: JsonKind): string {
    if (kind === 'string') return JSON.stringify(value);
    if (kind === 'null') return 'null';
    return String(value);
}

/** The rows to show: every node whose ancestors are all in `expanded`. */
export function flattenTree(data: unknown, expanded: ReadonlySet<string>): TreeRow[] {
    const rows: TreeRow[] = [];
    const visit = (value: unknown, path: JsonPathSegment[], parentId: string | null) => {
        const id = formatJsonPath(path);
        const kind = kindOf(value);
        const kids = children(value);
        const expandable = kids.length > 0;
        const isOpen = expandable && expanded.has(id);
        const last = path.at(-1);
        rows.push({
            id,
            parentId,
            key: last === undefined ? null : String(last),
            depth: path.length,
            kind,
            count: kids.length,
            preview: expandable || kind === 'object' || kind === 'array' ? '' : preview(value, kind),
            expandable,
            expanded: isOpen
        });
        if (isOpen) for (const [key, child] of kids) visit(child, [...path, key], id);
    };
    visit(data, [], null);
    return rows;
}

/** Ids of nodes to expand at first: the root and its descendants down to `depth`. */
export function initialExpanded(data: unknown, depth: number): Set<string> {
    const ids = new Set<string>();
    const visit = (value: unknown, path: JsonPathSegment[]) => {
        if (path.length >= depth) return;
        ids.add(formatJsonPath(path));
        for (const [key, child] of children(value)) visit(child, [...path, key]);
    };
    visit(data, []);
    return ids;
}

/** Whether a key or primitive value contains `query` (case-insensitive). */
export function matchesQuery(text: string, query: string): boolean {
    return query !== '' && text.toLowerCase().includes(query.toLowerCase());
}

/** Finds nodes whose key or primitive value matches; returns their count and every ancestor id to expand. */
export function searchTree(data: unknown, query: string): { count: number; ancestors: Set<string> } {
    const ancestors = new Set<string>();
    let count = 0;
    if (!query) return { count, ancestors };
    const visit = (value: unknown, path: JsonPathSegment[], chain: string[]) => {
        const kind = kindOf(value);
        const last = path.at(-1);
        const keyHit = last !== undefined && matchesQuery(String(last), query);
        const valueHit = kind !== 'object' && kind !== 'array' && matchesQuery(preview(value, kind), query);
        if (keyHit || valueHit) {
            count++;
            for (const id of chain) ancestors.add(id);
        }
        const id = formatJsonPath(path);
        for (const [key, child] of children(value)) visit(child, [...path, key], [...chain, id]);
    };
    visit(data, [], []);
    return { count, ancestors };
}

export interface TextPart {
    text: string;
    hit: boolean;
}

/** Splits text around case-insensitive matches of `query`, for highlighting without HTML. */
export function splitMatches(text: string, query: string): TextPart[] {
    if (!query) return [{ text, hit: false }];
    const parts: TextPart[] = [];
    const lower = text.toLowerCase();
    const needle = query.toLowerCase();
    let from = 0;
    for (let at = lower.indexOf(needle); at !== -1; at = lower.indexOf(needle, from)) {
        if (at > from) parts.push({ text: text.slice(from, at), hit: false });
        parts.push({ text: text.slice(at, at + needle.length), hit: true });
        from = at + needle.length;
    }
    if (from < text.length) parts.push({ text: text.slice(from), hit: false });
    return parts;
}
