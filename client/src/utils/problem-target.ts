/** What a world problem is about, found from its path: a step (and maybe one block), a path, a talent or a table. */
export type ProblemTarget =
    | { kind: 'step'; index: number; block: number | null }
    | { kind: 'talent-page'; index: number; block: number }
    | { kind: 'path'; index: number }
    | { kind: 'talent'; index: number }
    | { kind: 'table'; id: string };

/** Reads a path such as `steps[2].blocks[1].bind` or `tables.heritage-folk.entries[0]`; null when it points at nothing selectable. */
export function problemTarget(path: string): ProblemTarget | null {
    const step = /^steps\[(\d+)\](?:\.blocks\[(\d+)\])?/.exec(path);
    if (step) return { kind: 'step', index: Number(step[1]), block: step[2] === undefined ? null : Number(step[2]) };
    const talentBlock = /^talents\[(\d+)\]\.blocks\[(\d+)\]/.exec(path);
    if (talentBlock) return { kind: 'talent-page', index: Number(talentBlock[1]), block: Number(talentBlock[2]) };
    const talent = /^talents\[(\d+)\]/.exec(path);
    if (talent) return { kind: 'talent', index: Number(talent[1]) };
    const worldPath = /^paths\[(\d+)\]/.exec(path);
    if (worldPath) return { kind: 'path', index: Number(worldPath[1]) };
    const table = /^tables(?:\.([A-Za-z0-9_$-]+)|\[("(?:[^"\\]|\\.)*")\])/.exec(path);
    if (table) return { kind: 'table', id: table[1] ?? (JSON.parse(table[2]) as string) };
    return null;
}
