/**
 * Names that stay unique within one kind of Data (paths, talents, lists). A name that clashes with one in `taken`
 * (any case, spaces around it ignored) gets " (2)" appended, or, when it already ends in "(n)", that number counts
 * up until the name is free: a second "Countermagic" becomes "Countermagic (2)", a second "Countermagic (2)" becomes
 * "Countermagic (3)".
 */

const NUMBERED = /^(.*?)\s*\((\d+)\)$/;

const key = (name: string) => name.trim().toLowerCase();

/** `name` (trimmed), or the first numbered form of it that no name in `taken` uses. */
export function uniqueName(name: string, taken: Iterable<string>): string {
    const trimmed = name.trim();
    const used = new Set([...taken].map(key));
    if (!used.has(key(trimmed))) return trimmed;
    const numbered = NUMBERED.exec(trimmed);
    const base = numbered ? numbered[1] : trimmed;
    let n = numbered ? Number(numbered[2]) + 1 : 2;
    while (used.has(key(`${base} (${n})`))) n++;
    return base ? `${base} (${n})` : `(${n})`;
}
