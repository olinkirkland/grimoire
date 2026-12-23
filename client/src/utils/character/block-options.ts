import type { PayloadValue } from '@/schema/primitives';
import { PATHS_SOURCE, LIST_PREFIX } from '@/schema/primitives';
import { sourceList } from '@/blocks/options';
import { itemId, itemLabel, type ListItem } from '@/schema/list';
import type { World } from '@/schema/world';
import { coreTalent } from './path-talents';

/** One option a block offers the player, whatever its source. */
export interface BlockOption {
    id: string;
    label: string;
    /** A second line: other names for a path ("Blademaster, Warrior…"). */
    subtitle?: string;
    description?: string;
    /** Set on a path option: its core talent's name, for the path card. */
    path?: { coreTalent?: string };
    /** A list item's payload, which a Choice block writes to its `payloadTarget`. */
    payload?: PayloadValue;
}

function fromItem(entry: ListItem): BlockOption {
    if (typeof entry === 'string') return { id: entry, label: entry };
    return { id: entry.id, label: entry.label, description: entry.description, payload: entry.payload };
}

/**
 * The options at `source`: a world list, the world's paths, or the strings another block wrote.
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
    if (source.startsWith(LIST_PREFIX)) {
        return (world.lists[source.slice(LIST_PREFIX.length)]?.items ?? []).map(fromItem);
    }
    if (source === PATHS_SOURCE) {
        return world.paths.map((path) => ({
            id: path.id,
            label: path.name,
            subtitle: path.tagline,
            description: path.description,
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

/** Option labels of a list, keyed by id. */
export function listLabels(world: World, listRef: string): { ids: string[]; labels: Map<string, string> } {
    const entries = world.lists[listRef.slice(LIST_PREFIX.length)]?.items ?? [];
    return { ids: entries.map(itemId), labels: new Map(entries.map((entry) => [itemId(entry), itemLabel(entry)])) };
}
