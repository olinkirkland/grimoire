import { itemLabel, type ListItem } from '@/schema/list';

/** The lists a suggestion draws from, as World Data gives them. */
export type SuggestionLists = Readonly<Record<string, { items: readonly ListItem[] } | undefined>>;

/** The current word of each list, by list id. */
export type SuggestionWords = Record<string, string>;

/** The parts of a suggestion the generator reads. */
export interface SuggestionSource {
    lists: readonly string[];
    templates?: readonly string[];
}

/** A number in [0, 1), as `Math.random` gives. Tests pass their own. */
export type Random = () => number;

const SLOT = /\{([^{}]+)\}/g;

/** The list ids a template's braces name, each once, in order: `"{a} of {b}"` → `['a', 'b']`. */
export function templateListIds(template: string): string[] {
    const ids = [...template.matchAll(SLOT)].map((match) => match[1].trim());
    return [...new Set(ids)];
}

/** The template with each `{list}` replaced by that list's word; a list with no word keeps its braces. */
export function fillTemplate(template: string, words: Readonly<SuggestionWords>): string {
    return template.replace(SLOT, (slot, id: string) => words[id.trim()] ?? slot);
}

function pick<T>(items: readonly T[], random: Random): T | undefined {
    if (!items.length) return undefined;
    return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

/** The assigned lists that World Data has, with at least one item. */
export function usableLists(source: SuggestionSource, lists: SuggestionLists): string[] {
    return source.lists.filter((id) => (lists[id]?.items.length ?? 0) > 0);
}

/** A random item label of a list, or undefined when the list is missing or empty. */
export function randomWord(id: string, lists: SuggestionLists, random: Random = Math.random): string | undefined {
    const item = pick(lists[id]?.items ?? [], random);
    return item === undefined ? undefined : itemLabel(item);
}

/** The lists a row shows for: the template's (assigned ones only), or every assigned list without a template. */
export function rowLists(source: SuggestionSource, template: string | undefined): string[] {
    if (template === undefined) return [...source.lists];
    return templateListIds(template).filter((id) => source.lists.includes(id));
}

/** New words for `ids`; a locked list keeps its current word (when it has one). */
export function rollWords(
    ids: readonly string[],
    lists: SuggestionLists,
    current: Readonly<SuggestionWords> = {},
    locked: ReadonlySet<string> = new Set(),
    random: Random = Math.random
): SuggestionWords {
    const words: SuggestionWords = {};
    for (const id of ids) {
        const word = locked.has(id) && current[id] !== undefined ? current[id] : randomWord(id, lists, random);
        if (word !== undefined) words[id] = word;
    }
    return words;
}

/** The full result: the template filled in, or (without one) the words side by side. */
export function composeSuggestion(
    source: SuggestionSource,
    template: string | undefined,
    words: Readonly<SuggestionWords>
): string {
    if (template !== undefined) return fillTemplate(template, words);
    return source.lists
        .map((id) => words[id])
        .filter((word): word is string => Boolean(word))
        .join(' ');
}

/**
 * One random suggestion: a random template filled with random words, or, without templates, a random item from a
 * random assigned list. Empty when no assigned list has items.
 */
export function randomSuggestion(
    source: SuggestionSource,
    lists: SuggestionLists,
    random: Random = Math.random
): string {
    const template = pick(source.templates ?? [], random);
    if (template !== undefined)
        return fillTemplate(template, rollWords(rowLists(source, template), lists, {}, new Set(), random));
    const id = pick(usableLists(source, lists), random);
    return id === undefined ? '' : (randomWord(id, lists, random) ?? '');
}

/**
 * The entries of a text list after a suggestion fills it: the first empty slot takes it, else it is added as a new
 * entry while there is room (`limit`), else it replaces the last entry.
 */
export function fillSlots(slots: readonly string[], limit: number, text: string): string[] {
    const list = [...slots];
    const empty = list.findIndex((entry) => entry.trim() === '');
    if (empty !== -1) list[empty] = text;
    else if (list.length < limit) list.push(text);
    else if (list.length) list[list.length - 1] = text;
    return list;
}
