import { TABLE_PREFIX } from '@/schema/primitives';
import { hasTalentPage, rawItemId, rawItemName, rawItems, rawTalentCore } from './designer-catalog';
import { rawStepBlocks, rawSteps } from './designer-draft';
import type { WorldDocument } from './world-library';

/**
 * Pure helpers for the World Designer's Data mode: the draft's paths, talents and tables as one list the left
 * panel filters and searches, and which tables a crucible block rolls on.
 */

/** The label and first entry of a table the designer adds. World content, not app text (like `NEW_STEP_LABEL`). */
export const NEW_TABLE_LABEL = 'New table';
export const NEW_TABLE_ENTRY = 'new entry';

export type DataKind = 'path' | 'talent' | 'table';
export type DataFilter = 'all' | DataKind;

/** One item of the Data list. Paths and talents carry their place in the draft; tables are keyed by id. */
export type DataItem =
    | { kind: 'path'; key: string; index: number; name: string }
    | { kind: 'talent'; key: string; index: number; name: string; core: boolean; page: boolean }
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

/** Every path, then every talent, then every table of the draft, each in stored order. */
export function dataItems(document: WorldDocument): DataItem[] {
    const crucible = crucibleTableIds(document);
    const paths = rawItems(document, 'paths').map((raw, index): DataItem => ({
        kind: 'path',
        key: `path-${index}`,
        index,
        name: rawItemName(raw)
    }));
    const talents = rawItems(document, 'talents').map((raw, index): DataItem => ({
        kind: 'talent',
        key: `talent-${index}`,
        index,
        name: rawItemName(raw),
        core: rawTalentCore(raw),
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

/** The items of one kind (or all), whose name holds `query` (any case, spaces around it ignored). */
export function filterDataItems(items: readonly DataItem[], filter: DataFilter, query: string): DataItem[] {
    const needle = query.trim().toLowerCase();
    return items.filter(
        (item) => (filter === 'all' || item.kind === filter) && (!needle || item.name.toLowerCase().includes(needle))
    );
}

/** An id `base`, `base-2`, `base-3`… that no table of the document has. */
function freshTableId(document: WorldDocument): string {
    const taken = rawTables(document);
    if (!('new-table' in taken)) return 'new-table';
    let n = 2;
    while (`new-table-${n}` in taken) n++;
    return `new-table-${n}`;
}

/** Adds a "New table" with one entry. Returns the new document and the table's id. */
export function addTable(document: WorldDocument): { document: WorldDocument; id: string } {
    const id = freshTableId(document);
    const table = { label: NEW_TABLE_LABEL, entries: [NEW_TABLE_ENTRY] };
    return { document: { ...document, tables: { ...rawTables(document), [id]: table } }, id };
}

/** The path a new talent joins: the selected path, else the selected talent's path, else the first path. */
export function pathForNewTalent(
    document: WorldDocument,
    selected: { kind: 'path' | 'talent'; index: number } | null
): string {
    if (selected?.kind === 'path') return rawItemId(rawItems(document, 'paths')[selected.index]);
    if (selected?.kind === 'talent') {
        const path = record(rawItems(document, 'talents')[selected.index])?.path;
        if (typeof path === 'string') return path;
    }
    return rawItemId(rawItems(document, 'paths')[0]);
}
