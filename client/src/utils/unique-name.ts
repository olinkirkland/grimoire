/**
 * Free names and ids: `nextFreeName` numbers an exact one (`name-2`), and `uniqueName` keeps names unique within one
 * kind of Data (paths, talents, lists). For `uniqueName`, a name that clashes with one in `taken`
 * (any case, spaces around it ignored) gets " (2)" appended, or, when it already ends in "(n)", that number counts
 * up until the name is free: a second "Countermagic" becomes "Countermagic (2)", a second "Countermagic (2)" becomes
 * "Countermagic (3)". `copyName` names a copy, comparing names the same way.
 */

const NUMBERED = /^(.*?)\s*\((\d+)\)$/;

/** The "(copy)" or "(copy 2)" endings of a name, however many it has. */
const COPY_ENDINGS = /(?:\s*\(copy(?: \d+)?\))+$/i;

const key = (name: string) => name.trim().toLowerCase();

/** The first of `numbered(from)`, `numbered(from + 1)`… that isn't taken. */
export function firstNumbered(numbered: (n: number) => string, isTaken: (name: string) => boolean, from = 2): string {
    let n = from;
    while (isTaken(numbered(n))) n++;
    return numbered(n);
}

/** `base`, or with `separator` and a number after it (`base-2`, `base-3`…), whichever `taken` doesn't have. */
export function nextFreeName(base: string, taken: Iterable<string>, separator: string): string {
    const used = new Set(taken);
    if (!used.has(base)) return base;
    return firstNumbered(
        (n) => `${base}${separator}${n}`,
        (name) => used.has(name)
    );
}

/** `name` (trimmed), or the first numbered form of it that no name in `taken` uses. */
export function uniqueName(name: string, taken: Iterable<string>): string {
    const trimmed = name.trim();
    const used = new Set([...taken].map(key));
    if (!used.has(key(trimmed))) return trimmed;
    const numbered = NUMBERED.exec(trimmed);
    const base = numbered ? numbered[1] : trimmed;
    return firstNumbered(
        (n) => `${base} (${n})`.trim(),
        (candidate) => used.has(key(candidate)),
        numbered ? Number(numbered[2]) + 1 : 2
    );
}

/**
 * The name of a copy of `name`: "<name> (copy)", then "<name> (copy 2)", "<name> (copy 3)"…, the first that no name
 * in `taken` uses. A copy of a copy is numbered as another copy of the original.
 */
export function copyName(name: string, taken: Iterable<string>): string {
    const base = name.trim().replace(COPY_ENDINGS, '');
    const used = new Set([...taken].map(key));
    return firstNumbered(
        (n) => `${base} ${n === 1 ? '(copy)' : `(copy ${n})`}`.trim(),
        (candidate) => used.has(key(candidate)),
        1
    );
}
