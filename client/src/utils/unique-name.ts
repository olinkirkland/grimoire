/**
 * Free names and ids: `nextFreeName` numbers an exact one (`name-2`), `uniqueName` keeps the names of systems, steps,
 * paths, talents and lists unique, and `copyName` names a copy. The last two compare names in any case, ignoring the
 * spaces around them.
 */

/** A name ending in a number in brackets. Longer numbers are part of the name: they are too large to count from. */
const NUMBERED = /^(.*?)\s*\((\d{1,9})\)$/;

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

/** A name's base and number: "Foo (3)" is `foo` and 3, "Foo" is `foo` and null. */
function splitName(name: string): { base: string; number: number | null } {
    const numbered = NUMBERED.exec(name.trim());
    return numbered ? { base: numbered[1], number: Number(numbered[2]) } : { base: name.trim(), number: null };
}

/**
 * `name` (trimmed) when no name in `taken` has the same base; otherwise numbered one past the highest in use: "Foo"
 * becomes "Foo (2)" beside "Foo", and "Foo (4)" beside "Foo (3)", even when plain "Foo" is free. A name that already
 * has a number keeps it when that exact name is free.
 */
export function uniqueName(name: string, taken: Iterable<string>): string {
    const { base, number } = splitName(name);
    const used = [...taken].map(splitName).filter((other) => key(other.base) === key(base));
    const free = number === null ? !used.length : !used.some((other) => other.number === number);
    if (free) return name.trim();
    const highest = Math.max(...used.map((other) => other.number ?? 1));
    return `${base} (${highest + 1})`.trim();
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
