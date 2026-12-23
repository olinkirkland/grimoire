/**
 * What a world problem is about, found from its path: a step (and maybe one block, by its place: its index in the
 * step's blocks, then in each frame down to it), a talent page's block, a sheet page or one of its boxes (by their
 * places in the stored sheet), a path, a talent or a list.
 */
export type ProblemTarget =
    | { kind: 'step'; index: number; block: number[] | null }
    | { kind: 'talent-page'; index: number; block: number[] }
    | { kind: 'sheet-page'; index: number }
    | { kind: 'sheet-box'; page: number; box: number }
    | { kind: 'path'; index: number }
    | { kind: 'talent'; index: number }
    | { kind: 'list'; id: string };

/** The block place a path goes on to after its owner (`.blocks[1].blocks[0]…`), or null when it names no block. */
function blockPlace(rest: string): number[] | null {
    const place: number[] = [];
    const pattern = /^\.blocks\[(\d+)\]/;
    for (let match = pattern.exec(rest); match; match = pattern.exec(rest)) {
        place.push(Number(match[1]));
        rest = rest.slice(match[0].length);
    }
    return place.length ? place : null;
}

/** Reads a path such as `steps[2].blocks[1].bind` or `lists.heritage-folk.items[0]`; null when it points at nothing selectable. */
export function problemTarget(path: string): ProblemTarget | null {
    const step = /^steps\[(\d+)\]/.exec(path);
    if (step) return { kind: 'step', index: Number(step[1]), block: blockPlace(path.slice(step[0].length)) };
    const sheet = /^sheet\.pages\[(\d+)\](?:\.boxes\[(\d+)\])?/.exec(path);
    if (sheet && sheet[2] !== undefined) return { kind: 'sheet-box', page: Number(sheet[1]), box: Number(sheet[2]) };
    if (sheet) return { kind: 'sheet-page', index: Number(sheet[1]) };
    const talent = /^talents\[(\d+)\]/.exec(path);
    const talentBlock = talent && blockPlace(path.slice(talent[0].length));
    if (talent && talentBlock) return { kind: 'talent-page', index: Number(talent[1]), block: talentBlock };
    if (talent) return { kind: 'talent', index: Number(talent[1]) };
    const worldPath = /^paths\[(\d+)\]/.exec(path);
    if (worldPath) return { kind: 'path', index: Number(worldPath[1]) };
    const list = /^lists(?:\.([A-Za-z0-9_$-]+)|\[("(?:[^"\\]|\\.)*")\])/.exec(path);
    if (list) return { kind: 'list', id: list[1] ?? (JSON.parse(list[2]) as string) };
    return null;
}
