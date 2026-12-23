import { itemLabel } from '@/schema/list';
import type { Random, SuggestionLists } from './suggestion';

/** Total generation attempts before giving up. */
const MAX_ATTEMPTS = 200;
/** Safety cap on a single generated name. */
const MAX_NAME_LENGTH = 40;
/** Most words in a generated name (first and last). */
const MAX_WORDS = 2;
const START = '^';
const END = '$';

function capitalize(word: string): string {
    return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Each prefix of `order` characters mapped to the characters that follow it in `names` (`$` ends a name). */
function buildModel(names: readonly string[], order: number): Map<string, string[]> {
    const model = new Map<string, string[]>();
    for (const name of names) {
        const padded = START.repeat(order) + name.toLowerCase() + END;
        for (let i = 0; i + order < padded.length; i++) {
            const prefix = padded.slice(i, i + order);
            const next = model.get(prefix) ?? [];
            next.push(padded[i + order]);
            model.set(prefix, next);
        }
    }
    return model;
}

/**
 * A new name built by a character-level Markov chain over `names` (order 3 when the average name is longer than six
 * characters, else 2): at least three characters, at most two words, not one of `names` (case ignored), each word capitalized. Null when
 * `names` is empty or no such name turns up within the attempt cap (e.g. the chain can only repeat its inputs).
 */
export function generateMarkovName(names: readonly string[], random: Random = Math.random): string | null {
    if (!names.length) return null;
    const averageLength = Math.floor(names.reduce((sum, name) => sum + name.length, 0) / names.length);
    const order = averageLength > 6 ? 3 : 2;
    const model = buildModel(names, order);
    const known = new Set(names.map((name) => name.toLowerCase()));

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        let prefix = START.repeat(order);
        let name = '';
        while (name.length < MAX_NAME_LENGTH) {
            const possible = model.get(prefix);
            if (!possible) break;
            const next = possible[Math.min(possible.length - 1, Math.floor(random() * possible.length))];
            if (next === END) break;
            name += next;
            prefix = prefix.slice(1) + next;
        }
        const trimmed = name.trim().replace(/\s+/g, ' ');
        if (trimmed.length < 3 || known.has(trimmed) || trimmed.split(' ').length > MAX_WORDS) continue;
        return trimmed.split(' ').map(capitalize).join(' ');
    }
    return null;
}

/** The item names of lists `ids` (missing lists give none), in order. */
export function namesOf(ids: readonly string[], lists: SuggestionLists): string[] {
    return ids.flatMap((id) => (lists[id]?.items ?? []).map(itemLabel));
}

/** One of `names` at random, or null when there are none. */
export function rollName(names: readonly string[], random: Random = Math.random): string | null {
    if (!names.length) return null;
    return names[Math.min(names.length - 1, Math.floor(random() * names.length))];
}
