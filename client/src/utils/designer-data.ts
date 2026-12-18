import { TABLE_PREFIX } from '@/schema/primitives';
import { hasTalentPage, rawItemName, rawItems, rawTalentCore } from './designer-catalog';
import { rawStepBlocks, rawSteps } from './designer-draft';
import { newId } from './slug-id';
import type { WorldDocument } from './world-library';

/**
 * Pure helpers for the World Designer's Data mode: the draft's paths, core talents, talents and tables as one list
 * the left panel filters (one category at a time) and searches, and which tables a crucible block rolls on.
 */

/** The first entry of a table the designer adds. World content, not app text. */
export const NEW_TABLE_ENTRY = 'new entry';

/** The Data categories: a talent marked core is listed under `core`, the others under `talent`. */
export const DATA_KINDS = ['path', 'core', 'talent', 'table'] as const;
export type DataKind = (typeof DATA_KINDS)[number];

/** One item of the Data list. Paths and talents carry their place in the draft; tables are keyed by id. */
export type DataItem =
    | { kind: 'path'; key: string; index: number; name: string }
    | { kind: 'core' | 'talent'; key: string; index: number; name: string; page: boolean }
    | { kind: 'table'; key: string; id: string; name: string; crucible: boolean };

function record(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/** The draft's tables as stored: whatever `tables` holds when it is an object, else none. */
export function rawTables(document: WorldDocument): Record<string, unknown> {
    return record(document.tables) ?? {};
}

/** What the designer shows for a stored table: its label, else its id. */
export function rawTableName(id: string, table: unknown): string {
    const label = record(table)?.label;
    return typeof label === 'string' && label.trim() ? label : id;
}

/** The ids of the tables any crucible block rolls on, in a step or on a talent's page. */
export function crucibleTableIds(document: WorldDocument): Set<string> {
    const ids = new Set<string>();
    const owners = [...rawSteps(document), ...rawItems(document, 'talents')];
    for (const owner of owners) {
        for (const block of rawStepBlocks(owner)) {
            const item = record(block);
            if (item?.type !== 'crucible' || !Array.isArray(item.tables)) continue;
            for (const ref of item.tables) {
                if (typeof ref === 'string' && ref.startsWith(TABLE_PREFIX)) ids.add(ref.slice(TABLE_PREFIX.length));
            }
        }
    }
    return ids;
}

/** Every path, then every talent (core or not), then every table of the draft, each in stored order. */
export function dataItems(document: WorldDocument): DataItem[] {
    const crucible = crucibleTableIds(document);
    const paths = rawItems(document, 'paths').map((raw, index): DataItem => ({
        kind: 'path',
        key: `path-${index}`,
        index,
        name: rawItemName(raw)
    }));
    const talents = rawItems(document, 'talents').map((raw, index): DataItem => ({
        kind: rawTalentCore(raw) ? 'core' : 'talent',
        key: `talent-${index}`,
        index,
        name: rawItemName(raw),
        page: hasTalentPage(raw)
    }));
    const tables = Object.entries(rawTables(document)).map(([id, raw]): DataItem => ({
        kind: 'table',
        key: `table-${id}`,
        id,
        name: rawTableName(id, raw),
        crucible: crucible.has(id)
    }));
    return [...paths, ...talents, ...tables];
}

/** The items of one kind, sorted by name (any case). */
export function sortedDataItems(items: readonly DataItem[], filter: DataKind): DataItem[] {
    return items
        .filter((item) => item.kind === filter)
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

/** The items of one kind whose name holds `query` (any case, spaces around it ignored), sorted by name. */
export function filterDataItems(items: readonly DataItem[], filter: DataKind, query: string): DataItem[] {
    const needle = query.trim().toLowerCase();
    return sortedDataItems(items, filter).filter((item) => !needle || item.name.toLowerCase().includes(needle));
}

/** Adds a table labelled `name` (its id: the name's slug and a random suffix) with one entry. Returns the new document and the table's id. */
export function addTable(document: WorldDocument, name: string): { document: WorldDocument; id: string } {
    const tables = rawTables(document);
    const id = newId(name, Object.keys(tables));
    const table = { label: name.trim(), entries: [NEW_TABLE_ENTRY] };
    return { document: { ...document, tables: { ...tables, [id]: table } }, id };
}

/** Sets a table's label (its id stays). A table that isn't an object, or isn't there, is left alone. */
export function setTableLabel(document: WorldDocument, id: string, label: string): WorldDocument {
    const tables = rawTables(document);
    const table = record(tables[id]);
    if (!table) return document;
    return { ...document, tables: { ...tables, [id]: { ...table, label } } };
}

/** Whether a Data item is the one a selection points at (a path or talent by place, a table by id). */
export function isSelectedData(
    item: DataItem,
    selection: { kind: string; index?: number; id?: string } | null
): boolean {
    if (!selection) return false;
    if (item.kind === 'table') return selection.kind === 'table' && selection.id === item.id;
    if (item.kind === 'path') return selection.kind === 'path' && selection.index === item.index;
    return selection.kind === 'talent' && selection.index === item.index;
}
