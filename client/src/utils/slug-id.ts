import { firstNumbered } from './unique-name';

/**
 * Ids for what the World Designer creates (steps, paths, talents, lists): a slug of the name typed at creation and
 * a short random suffix, like `fighter-x7k2`. The id is fixed once made, so renaming never changes it.
 */

const SUFFIX_LENGTH = 4;
const MAX_SLUG_LENGTH = 32;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';

/** `text` as lowercase words joined by hyphens (letters and digits only, accents dropped); '' when nothing is left. */
export function slugify(text: string): string {
    return text
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, MAX_SLUG_LENGTH)
        .replace(/-+$/, '');
}

function suffix(random: () => number): string {
    let result = '';
    for (let i = 0; i < SUFFIX_LENGTH; i++)
        result += ALPHABET[Math.floor(random() * ALPHABET.length) % ALPHABET.length];
    return result;
}

/**
 * An id for something named `name`: its slug (or `item` when the name has no letters or digits), a hyphen and four
 * random characters, different from every id in `taken`. `random` is injectable for tests.
 */
export function newId(name: string, taken: Iterable<string>, random: () => number = Math.random): string {
    const used = new Set(taken);
    const base = slugify(name) || 'item';
    for (let attempt = 0; attempt < 100; attempt++) {
        const id = `${base}-${suffix(random)}`;
        if (!used.has(id)) return id;
    }
    // Practically unreachable: fall back to a counter so the result is still unique.
    return firstNumbered(
        (n) => `${base}-${n}`,
        (id) => used.has(id)
    );
}
