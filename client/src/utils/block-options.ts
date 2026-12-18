import type { PayloadValue } from '@/schema/primitives';
import { PATHS_SOURCE, TABLE_PREFIX } from '@/schema/primitives';
import { sourceList } from '@/blocks/options';
import { entryId, entryLabel, type TableEntry } from '@/schema/table';
import type { World } from '@/schema/world';
import { coreTalent } from './path-talents';

/** One option a block offers the player, whatever its source. */
export interface BlockOption {
    id: string;
    label: string;
    /** A second line: other names for a path ("Blademaster, Warrior…"). */
    subtitle?: string;
    text?: string;
    tags?: string[];
    /** Set on a path option: its core talent's name, for the path card. */
    path?: { coreTalent?: string };
    payload?: Record<string, PayloadValue>;
}

function fromEntry(entry: TableEntry): BlockOption {
    if (typeof entry === 'string') return { id: entry, label: entry };
    return { id: entry.id, label: entry.label, text: entry.text, tags: entry.tags, payload: entry.payload };
}

/**
 * The options at `source`: a world table, the world's paths, or the strings another block wrote.
 * Several sources are offered together, without repeats.
 */
export function sourceOptions(
    source: string | readonly string[],
    world: World,
    fields: Readonly<Record<string, unknown>>
): BlockOption[] {
    if (typeof source !== 'string') {
        const seen = new Set<string>();
        return sourceList(source)
            .flatMap((one) => sourceOptions(one, world, fields))
            .filter((option) => !seen.has(option.id) && Boolean(seen.add(option.id)));
    }
    if (source.startsWith(TABLE_PREFIX)) {
        return (world.tables[source.slice(TABLE_PREFIX.length)]?.entries ?? []).map(fromEntry);
    }
    if (source === PATHS_SOURCE) {
        return world.paths.map((path) => ({
            id: path.id,
            label: path.name,
            subtitle: path.also,
            text: path.description,
            path: { coreTalent: coreTalent(world, path.id)?.name }
        }));
    }
    const value = fields[source];
    const words = typeof value === 'string' ? [value] : Array.isArray(value) ? value : [];
    const seen = new Set<string>();
    return words
        .filter((word): word is string => typeof word === 'string' && word.trim() !== '')
        .filter((word) => !seen.has(word) && Boolean(seen.add(word)))
        .map((word) => ({ id: word, label: word }));
}

/**
 * Keeps options whose tags include the answer at `filterBy`. Options without tags always show, and
 * nothing is filtered until that answer is a string.
 */
export function filterOptions(options: BlockOption[], filterValue: unknown): BlockOption[] {
    if (typeof filterValue !== 'string' || filterValue === '') return options;
    return options.filter((option) => !option.tags?.length || option.tags.includes(filterValue));
}

/** Option labels of a table, keyed by id (crucible words are written as labels). */
export function tableLabels(world: World, tableRef: string): { ids: string[]; labels: Map<string, string> } {
    const entries = world.tables[tableRef.slice(TABLE_PREFIX.length)]?.entries ?? [];
    return { ids: entries.map(entryId), labels: new Map(entries.map((entry) => [entryId(entry), entryLabel(entry)])) };
}
