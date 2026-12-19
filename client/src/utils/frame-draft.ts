import { withOwnerBlocks, type BlockOwner } from './designer-draft';
import type { WorldDocument } from './world-library';

/**
 * Pure helpers for blocks inside frames on the designer's draft. A block is found by its `BlockPlace`: its place
 * in the owner's stored `blocks`, and, for a block inside a frame, its place in that frame's `blocks` too. Like
 * `designer-draft`, every helper returns a new document and leaves the one it was given alone.
 */

/** Where a stored block is: `index` in the owner's blocks; with `inner`, the block at `inner` inside that frame. */
export interface BlockPlace {
    index: number;
    inner?: number;
}

/** A place in one list of blocks: the owner's own (`frame: null`) or the frame at `frame`. */
export interface ListSpot {
    frame: number | null;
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

/** A copy of the blocks inside the stored frame at `index`, or null when that block isn't a frame. */
function frameList(blocks: unknown[], index: number): unknown[] | null {
    const frame = record(blocks[index]);
    if (frame?.type !== 'frame') return null;
    return Array.isArray(frame.blocks) ? [...(frame.blocks as unknown[])] : [];
}

function setFrameList(blocks: unknown[], index: number, inner: unknown[]) {
    blocks[index] = { ...record(blocks[index]), blocks: inner };
}

/** Applies `change` to the list a block is in (the owner's, or its frame's); null leaves the document alone. */
function withList(
    document: WorldDocument,
    owner: BlockOwner,
    frame: number | null,
    change: (list: unknown[]) => unknown[] | null
): WorldDocument {
    return withOwnerBlocks(document, owner, (blocks) => {
        if (frame === null) return change(blocks);
        const inner = frameList(blocks, frame);
        const next = inner && change(inner);
        if (!next) return null;
        setFrameList(blocks, frame, next);
        return blocks;
    });
}

/** Replaces the stored block at `place` (what a designer form emitted). */
export function replaceBlockAt(
    document: WorldDocument,
    owner: BlockOwner,
    place: BlockPlace,
    block: unknown
): WorldDocument {
    const frame = place.inner === undefined ? null : place.index;
    const at = place.inner ?? place.index;
    return withList(document, owner, frame, (list) =>
        at < 0 || at >= list.length ? null : list.map((item, i) => (i === at ? block : item))
    );
}

/** Removes the stored block at `place`. */
export function removeBlockAt(document: WorldDocument, owner: BlockOwner, place: BlockPlace): WorldDocument {
    const frame = place.inner === undefined ? null : place.index;
    const at = place.inner ?? place.index;
    return withList(document, owner, frame, (list) =>
        at < 0 || at >= list.length ? null : list.filter((_item, i) => i !== at)
    );
}

/** Inserts `block` into the frame at `frame`: after its block at `after`, or at the end. Null when it can't. */
export function insertInFrame(
    document: WorldDocument,
    owner: BlockOwner,
    frame: number,
    block: unknown,
    after: number | null
): { document: WorldDocument; place: BlockPlace } | null {
    if (isRawFrame(block)) return null;
    let inner = -1;
    const next = withList(document, owner, frame, (list) => {
        inner = after !== null && after >= 0 && after < list.length ? after + 1 : list.length;
        list.splice(inner, 0, block);
        return list;
    });
    return next === document ? null : { document: next, place: { index: frame, inner } };
}

/**
 * Moves a block from one spot to another: within a list (a reorder), into a frame, or out of one. `to.index` is
 * its place in the target list once it has been taken out of its own. A frame never goes inside a frame, and a
 * target that isn't a frame or is out of range leaves the document alone. Returns the new document and where the
 * block ended up, or null when it can't move.
 */
export function transferBlock(
    document: WorldDocument,
    owner: BlockOwner,
    from: ListSpot,
    to: ListSpot
): { document: WorldDocument; place: BlockPlace } | null {
    let place: BlockPlace | null = null;
    const next = withOwnerBlocks(document, owner, (blocks) => {
        const source = from.frame === null ? blocks : frameList(blocks, from.frame);
        if (!source || from.index < 0 || from.index >= source.length) return null;
        const [block] = source.splice(from.index, 1);
        if (from.frame !== null) setFrameList(blocks, from.frame, source);
        const frame = to.frame !== null && from.frame === null && from.index < to.frame ? to.frame - 1 : to.frame;
        if (frame !== null && isRawFrame(block)) return null;
        const target = frame === null ? blocks : frameList(blocks, frame);
        if (!target || to.index < 0 || to.index > target.length) return null;
        target.splice(to.index, 0, block);
        if (frame !== null) setFrameList(blocks, frame, target);
        place = frame === null ? { index: to.index } : { index: frame, inner: to.index };
        return blocks;
    });
    return place && next !== document ? { document: next, place } : null;
}

/** Where a block at `place` is once the block at `from` moved to `to` (see `transferBlock`); the moved block follows. */
export function placeAfterTransfer(place: BlockPlace, from: ListSpot, to: ListSpot): BlockPlace {
    let { index, inner } = place;
    let moved = false;
    if (from.frame === null) {
        if (index === from.index) moved = true;
        else if (index > from.index) index--;
    } else if (index === from.frame && inner !== undefined) {
        if (inner === from.index) moved = true;
        else if (inner > from.index) inner--;
    }
    const frame = to.frame !== null && from.frame === null && from.index < to.frame ? to.frame - 1 : to.frame;
    if (moved) {
        if (frame !== null) return { index: frame, inner: to.index };
        // A moved frame keeps the block selected inside it.
        return from.frame === null && inner !== undefined ? { index: to.index, inner } : { index: to.index };
    }
    if (frame === null) return index >= to.index ? withInner(index + 1, inner) : withInner(index, inner);
    if (index === frame && inner !== undefined && inner >= to.index) inner++;
    return withInner(index, inner);
}

/** Where a block at `place` is once the block at `removed` is gone, or null when it went with it. */
export function placeAfterRemove(place: BlockPlace, removed: BlockPlace): BlockPlace | null {
    if (removed.inner === undefined) {
        if (place.index === removed.index) return null;
        return withInner(place.index > removed.index ? place.index - 1 : place.index, place.inner);
    }
    if (place.index !== removed.index || place.inner === undefined) return place;
    if (place.inner === removed.inner) return null;
    return withInner(place.index, place.inner > removed.inner ? place.inner - 1 : place.inner);
}

function withInner(index: number, inner: number | undefined): BlockPlace {
    return inner === undefined ? { index } : { index, inner };
}
