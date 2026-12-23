import type { CharacterSummary } from './character-summary';

/** How Home orders the characters: last modified first, or by name. */
export const CHARACTER_SORTS = ['edited', 'name'] as const;

export type CharacterSort = (typeof CHARACTER_SORTS)[number];

export const DEFAULT_CHARACTER_SORT: CharacterSort = 'edited';

export function isCharacterSort(value: unknown): value is CharacterSort {
    return typeof value === 'string' && (CHARACTER_SORTS as readonly string[]).includes(value);
}

function editedTime(summary: CharacterSummary): number | null {
    if (!summary.editedAt) return null;
    const time = Date.parse(summary.editedAt);
    return Number.isNaN(time) ? null : time;
}

const byName = (a: CharacterSummary, b: CharacterSummary) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true });

/**
 * A sorted copy. `edited` puts the latest change first; characters with no (readable) edit time come last, by
 * name. `name` is A–Z, ignoring case. Ties keep their saved order.
 */
export function sortCharacters(summaries: readonly CharacterSummary[], sort: CharacterSort): CharacterSummary[] {
    const list = [...summaries];
    if (sort === 'name') return list.sort(byName);
    return list.sort((a, b) => {
        const ta = editedTime(a);
        const tb = editedTime(b);
        if (ta === null && tb === null) return byName(a, b);
        if (ta === null) return 1;
        if (tb === null) return -1;
        return tb - ta;
    });
}
