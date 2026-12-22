import { MAX_FRAME_DEPTH, rawFrameHeight } from '@/blocks/frame';
import { withOwnerBlocks, type BlockOwner } from './designer-draft';
import type { WorldDocument } from './world-library';

/**
 * Pure helpers for blocks inside frames (and frames inside frames) on the designer's draft. A block is found by its
 * `BlockPlace`: its place in the owner's stored `blocks`, then its place in that frame's `blocks`, and so on. Like
 * `designer-draft`, every helper returns a new document and leaves the one it was given alone.
 */

/** Where a stored block is: its index in the owner's blocks, then in each frame down to it (`[2, 0]`: frame 2's first). */
export type BlockPlace = number[];

/** A place in one list of blocks: the list (the owner's own `[]`, or the frame at that place) and an index in it. */
export interface ListSpot {
    list: BlockPlace;
    index: number;
}

function record(value: unknown): Record<string, unknown> | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null;
}

/** Whether a stored block is a frame. */
export function isRawFrame(block: unknown): boolean {
    return record(block)?.type === 'frame';
}

/** Whether `prefix` is the start of `path` (or all of it). */
export function startsWith(path: readonly number[], prefix: readonly number[]): boolean {
    return prefix.length <= path.length && prefix.every((value, i) => path[i] === value);
}

/** Whether a stored block fits in the list at `list`: a frame may not nest past `MAX_FRAME_DEPTH`. */
export function fitsIn(block: unknown, list: readonly number[]): boolean {
    return list.length + rawFrameHeight(block) <= MAX_FRAME_DEPTH;
}

/**
 * `blocks` with `change` applied to the list at `list` (the blocks themselves for `[]`, else the frame's down that
 * path); null when the path doesn't lead to a frame or `change` returns null.
 */
function changeList(
    blocks: readonly unknown[],
    list: readonly number[],
    change: (items: unknown[]) => unknown[] | null
): unknown[] | null {
    if (!list.length) return change([...blocks]);
    const [head, ...rest] = list;
    const frame = record(blocks[head]);
    if (frame?.type !== 'frame') return null;
    const inner = changeList(Array.isArray(frame.blocks) ? (frame.blocks as unknown[]) : [], rest, change);
    return inner && blocks.map((item, i) => (i === head ? { ...frame, blocks: inner } : item));
}

/** The stored list at `list`, or null when the path doesn't lead to a frame. */
function listAt(blocks: readonly unknown[], list: readonly number[]): unknown[] | null {
    let items: unknown = blocks;
    for (const index of list) {
        const frame = record((items as unknown[])[index]);
        if (frame?.type !== 'frame') return null;
        items = Array.isArray(frame.blocks) ? frame.blocks : [];
    }
    return items as unknown[];
}

function withList(
    document: WorldDocument,
    owner: BlockOwner,
    list: readonly number[],
    change: (items: unknown[]) => unknown[] | null
): WorldDocument {
    return withOwnerBlocks(document, owner, (blocks) => changeList(blocks, list, change));
}

/** Replaces the stored block at `place` (what a designer form emitted). */
export function replaceBlockAt(
    document: WorldDocument,
    owner: BlockOwner,
    place: BlockPlace,
    block: unknown
): WorldDocument {
    const at = place[place.length - 1];
    if (at === undefined) return document;
    return withList(document, owner, place.slice(0, -1), (list) =>
        at < 0 || at >= list.length ? null : list.map((item, i) => (i === at ? block : item))
    );
}

/** Removes the stored block at `place`. */
export function removeBlockAt(document: WorldDocument, owner: BlockOwner, place: BlockPlace): WorldDocument {
    const at = place[place.length - 1];
    if (at === undefined) return document;
    return withList(document, owner, place.slice(0, -1), (list) =>
        at < 0 || at >= list.length ? null : list.filter((_item, i) => i !== at)
    );
}

/**
 * Inserts `block` into the list at `list` (the owner's own `[]`, or a frame's): after its block at `after`, or at the
 * end. Null when it can't (no frame there, or a frame that would nest too deep).
 */
export function insertInList(
    document: WorldDocument,
    owner: BlockOwner,
    list: BlockPlace,
    block: unknown,
    after: number | null
): { document: WorldDocument; place: BlockPlace } | null {
    if (!fitsIn(block, list)) return null;
    let inner = -1;
    const next = withList(document, owner, list, (items) => {
        inner = after !== null && after >= 0 && after < items.length ? after + 1 : items.length;
        items.splice(inner, 0, block);
        return items;
    });
    return next === document ? null : { document: next, place: [...list, inner] };
}

/** Where a block at `place` is once the block at `removed` is gone, or null when it went with it (it or inside it). */
export function placeAfterRemove(place: BlockPlace, removed: BlockPlace): BlockPlace | null {
    if (startsWith(place, removed)) return null;
    const k = removed.length - 1;
    if (k < 0 || !startsWith(place, removed.slice(0, k)) || place[k] < removed[k]) return [...place];
    return place.map((value, i) => (i === k ? value - 1 : value));
}

/** Where a block at `place` is once a block went in at `inserted`. */
function placeAfterInsert(place: BlockPlace, inserted: BlockPlace): BlockPlace {
    const k = inserted.length - 1;
    if (k < 0 || place.length <= k || !startsWith(place, inserted.slice(0, k)) || place[k] < inserted[k])
        return [...place];
    return place.map((value, i) => (i === k ? value + 1 : value));
}

/** The target list of a move once the moved block is out of its own: its place may shift up by one. */
function targetList(from: ListSpot, to: ListSpot): BlockPlace | null {
    return placeAfterRemove(to.list, [...from.list, from.index]);
}

/**
 * Moves a block from one spot to another: within a list (a reorder), into a frame, or out of one. `to.index` is
 * its place in the target list once it has been taken out of its own. A frame never goes inside itself or nests
 * deeper than `MAX_FRAME_DEPTH`, and a target that isn't a frame or is out of range leaves the document alone.
 * Returns the new document and where the block ended up, or null when it can't move.
 */
export function transferBlock(
    document: WorldDocument,
    owner: BlockOwner,
    from: ListSpot,
    to: ListSpot
): { document: WorldDocument; place: BlockPlace } | null {
    const list = targetList(from, to);
    if (!list) return null;
    let place: BlockPlace | null = null;
    const next = withOwnerBlocks(document, owner, (blocks) => {
        const source = listAt(blocks, from.list);
        if (!source || from.index < 0 || from.index >= source.length) return null;
        const block = source[from.index];
        if (!fitsIn(block, list)) return null;
        const taken = changeList(blocks, from.list, (items) => items.filter((_item, i) => i !== from.index));
        const target = taken && listAt(taken, list);
        if (!target || to.index < 0 || to.index > target.length) return null;
        place = [...list, to.index];
        return changeList(taken, list, (items) => {
            items.splice(to.index, 0, block);
            return items;
        });
    });
    return place && next !== document ? { document: next, place } : null;
}

/**
 * Where a block at `place` is once the block at `from` moved to `to` (see `transferBlock`); the moved block follows,
 * and so does a block inside a moved frame.
 */
export function placeAfterTransfer(place: BlockPlace, from: ListSpot, to: ListSpot): BlockPlace {
    const moved = [...from.list, from.index];
    const list = targetList(from, to);
    if (!list) return [...place];
    const landed = [...list, to.index];
    if (startsWith(place, moved)) return [...landed, ...place.slice(moved.length)];
    const rest = placeAfterRemove(place, moved) ?? place;
    return placeAfterInsert(rest, landed);
}
