import { describe, expect, it } from 'vitest';
import {
    insertInFrame,
    placeAfterRemove,
    placeAfterTransfer,
    removeBlockAt,
    replaceBlockAt,
    transferBlock
} from './frame-draft';
import type { WorldDocument } from './world-library';

const owner = { kind: 'step' as const, index: 0 };
const frame = (...blocks: string[]) => ({ type: 'frame', style: 'plain', blocks: blocks.map((id) => ({ id })) });
const doc = (blocks: unknown[]): WorldDocument => ({ id: 'w', name: 'W', steps: [{ id: 's', blocks }] });
const blocksOf = (document: WorldDocument | undefined) =>
    ((document?.steps as { blocks: unknown[] }[])[0].blocks as Record<string, unknown>[]).map((block) =>
        block.type === 'frame' ? (block.blocks as { id: string }[]).map((inner) => inner.id) : block.id
    );

describe('frame draft helpers', () => {
    it('moves a block into a frame, adjusting for the block taken out before it', () => {
        const start = doc([{ id: 'a' }, frame('x'), { id: 'b' }]);
        const moved = transferBlock(start, owner, { frame: null, index: 0 }, { frame: 1, index: 1 });
        expect(blocksOf(moved?.document)).toEqual([['x', 'a'], 'b']);
        expect(moved?.place).toEqual({ index: 0, inner: 1 });
        expect(blocksOf(start)).toEqual(['a', ['x'], 'b']);
    });

    it('moves a block out of a frame and reorders inside one', () => {
        const start = doc([frame('x', 'y'), { id: 'b' }]);
        const out = transferBlock(start, owner, { frame: 0, index: 0 }, { frame: null, index: 2 });
        expect(blocksOf(out?.document)).toEqual([['y'], 'b', 'x']);
        expect(out?.place).toEqual({ index: 2 });
        const swapped = transferBlock(start, owner, { frame: 0, index: 1 }, { frame: 0, index: 0 });
        expect(blocksOf(swapped?.document)).toEqual([['y', 'x'], 'b']);
    });

    it('never puts a frame inside a frame and refuses spots out of range', () => {
        const start = doc([frame('x'), frame('y')]);
        expect(transferBlock(start, owner, { frame: null, index: 0 }, { frame: 1, index: 0 })).toBeNull();
        expect(transferBlock(start, owner, { frame: 0, index: 3 }, { frame: null, index: 0 })).toBeNull();
        expect(transferBlock(start, owner, { frame: 0, index: 0 }, { frame: 1, index: 5 })).toBeNull();
        expect(insertInFrame(start, owner, 0, frame(), null)).toBeNull();
    });

    it('inserts, replaces and removes blocks inside a frame', () => {
        const start = doc([frame('x', 'y')]);
        const added = insertInFrame(start, owner, 0, { id: 'n' }, 0);
        expect(blocksOf(added?.document)).toEqual([['x', 'n', 'y']]);
        expect(added?.place).toEqual({ index: 0, inner: 1 });
        const replaced = replaceBlockAt(start, owner, { index: 0, inner: 1 }, { id: 'z' });
        expect(blocksOf(replaced)).toEqual([['x', 'z']]);
        expect(blocksOf(removeBlockAt(start, owner, { index: 0, inner: 0 }))).toEqual([['y']]);
    });

    it('keeps the selection on the same block after a move or a removal', () => {
        // The moved block follows; others shift.
        expect(placeAfterTransfer({ index: 0 }, { frame: null, index: 0 }, { frame: 1, index: 1 })).toEqual({
            index: 0,
            inner: 1
        });
        expect(placeAfterTransfer({ index: 2 }, { frame: null, index: 0 }, { frame: 1, index: 1 })).toEqual({
            index: 1
        });
        expect(placeAfterTransfer({ index: 0, inner: 1 }, { frame: 0, index: 0 }, { frame: null, index: 1 })).toEqual({
            index: 0,
            inner: 0
        });
        expect(placeAfterRemove({ index: 0, inner: 2 }, { index: 0, inner: 1 })).toEqual({ index: 0, inner: 1 });
        expect(placeAfterRemove({ index: 0, inner: 1 }, { index: 0 })).toBeNull();
        expect(placeAfterRemove({ index: 2 }, { index: 0, inner: 0 })).toEqual({ index: 2 });
    });
});
