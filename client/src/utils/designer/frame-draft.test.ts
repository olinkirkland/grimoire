import { describe, expect, it } from 'vitest';
import {
    insertInList,
    placeAfterRemove,
    placeAfterTransfer,
    removeBlockAt,
    replaceBlockAt,
    transferBlock
} from './frame-draft';
import type { WorldDocument } from '@/utils/world/world-library';

const owner = { kind: 'step' as const, index: 0 };
const frame = (...blocks: unknown[]) => ({
    type: 'frame',
    style: 'plain',
    blocks: blocks.map((block) => (typeof block === 'string' ? { id: block } : block))
});
const doc = (blocks: unknown[]): WorldDocument => ({ id: 'w', name: 'W', steps: [{ id: 's', blocks }] });
type Shape = string | Shape[];
const shape = (block: Record<string, unknown>): Shape =>
    block.type === 'frame' ? (block.blocks as Record<string, unknown>[]).map(shape) : (block.id as string);
const blocksOf = (document: WorldDocument | undefined) =>
    ((document?.steps as { blocks: unknown[] }[])[0].blocks as Record<string, unknown>[]).map(shape);

describe('frame draft helpers', () => {
    it('moves a block into a frame, adjusting for the block taken out before it', () => {
        const start = doc([{ id: 'a' }, frame('x'), { id: 'b' }]);
        const moved = transferBlock(start, owner, { list: [], index: 0 }, { list: [1], index: 1 });
        expect(blocksOf(moved?.document)).toEqual([['x', 'a'], 'b']);
        expect(moved?.place).toEqual([0, 1]);
        expect(blocksOf(start)).toEqual(['a', ['x'], 'b']);
    });

    it('moves a block out of a frame and reorders inside one', () => {
        const start = doc([frame('x', 'y'), { id: 'b' }]);
        const out = transferBlock(start, owner, { list: [0], index: 0 }, { list: [], index: 2 });
        expect(blocksOf(out?.document)).toEqual([['y'], 'b', 'x']);
        expect(out?.place).toEqual([2]);
        const swapped = transferBlock(start, owner, { list: [0], index: 1 }, { list: [0], index: 0 });
        expect(blocksOf(swapped?.document)).toEqual([['y', 'x'], 'b']);
    });

    it('nests frames inside frames, between nested frames and back out', () => {
        const start = doc([frame('x'), frame('y', frame('z'))]);
        const nested = transferBlock(start, owner, { list: [], index: 0 }, { list: [1], index: 0 });
        expect(blocksOf(nested?.document)).toEqual([[['x'], 'y', ['z']]]);
        expect(nested?.place).toEqual([0, 0]);
        const across = transferBlock(
            nested?.document ?? start,
            owner,
            { list: [0, 0], index: 0 },
            { list: [0, 2], index: 1 }
        );
        expect(blocksOf(across?.document)).toEqual([[[], 'y', ['z', 'x']]]);
        expect(across?.place).toEqual([0, 2, 1]);
        const out = transferBlock(across?.document ?? start, owner, { list: [0, 2], index: 0 }, { list: [], index: 0 });
        expect(blocksOf(out?.document)).toEqual(['z', [[], 'y', ['x']]]);
    });

    it('never puts a frame inside itself or past the depth limit, and refuses spots out of range', () => {
        const start = doc([frame(frame(frame('x'))), frame('y'), frame(frame('z'))]);
        expect(transferBlock(start, owner, { list: [], index: 0 }, { list: [0], index: 0 })).toBeNull();
        expect(transferBlock(start, owner, { list: [], index: 0 }, { list: [1], index: 0 })).toBeNull();
        expect(transferBlock(start, owner, { list: [], index: 2 }, { list: [1], index: 0 })).not.toBeNull();
        expect(transferBlock(start, owner, { list: [], index: 1 }, { list: [0, 0, 0], index: 0 })).toBeNull();
        expect(transferBlock(start, owner, { list: [1], index: 3 }, { list: [], index: 0 })).toBeNull();
        expect(transferBlock(start, owner, { list: [1], index: 0 }, { list: [2], index: 5 })).toBeNull();
        expect(insertInList(start, owner, [0, 0, 0], frame(), null)).toBeNull();
        expect(insertInList(start, owner, [0, 0], frame(), null)?.place).toEqual([0, 0, 1]);
        expect(insertInList(start, owner, [1, 0], { id: 'n' }, null)).toBeNull();
    });

    it('inserts, replaces and removes blocks inside a frame, nested ones too', () => {
        const start = doc([frame('x', 'y', frame('d'))]);
        const added = insertInList(start, owner, [0], { id: 'n' }, 0);
        expect(blocksOf(added?.document)).toEqual([['x', 'n', 'y', ['d']]]);
        expect(added?.place).toEqual([0, 1]);
        expect(insertInList(start, owner, [], { id: 't' }, null)?.place).toEqual([1]);
        const replaced = replaceBlockAt(start, owner, [0, 1], { id: 'z' });
        expect(blocksOf(replaced)).toEqual([['x', 'z', ['d']]]);
        expect(blocksOf(replaceBlockAt(start, owner, [0, 2, 0], { id: 'e' }))).toEqual([['x', 'y', ['e']]]);
        expect(blocksOf(removeBlockAt(start, owner, [0, 0]))).toEqual([['y', ['d']]]);
        expect(blocksOf(removeBlockAt(start, owner, [0, 2, 0]))).toEqual([['x', 'y', []]]);
        expect(removeBlockAt(start, owner, [0, 0, 0])).toBe(start);
    });

    it('keeps the selection on the same block after a move or a removal', () => {
        // The moved block follows; others shift.
        expect(placeAfterTransfer([0], { list: [], index: 0 }, { list: [1], index: 1 })).toEqual([0, 1]);
        expect(placeAfterTransfer([2], { list: [], index: 0 }, { list: [1], index: 1 })).toEqual([1]);
        expect(placeAfterTransfer([0, 1], { list: [0], index: 0 }, { list: [], index: 1 })).toEqual([0, 0]);
        // A block inside a moved frame goes with it.
        expect(placeAfterTransfer([2, 0, 1], { list: [], index: 2 }, { list: [0], index: 0 })).toEqual([0, 0, 0, 1]);
        expect(placeAfterRemove([0, 2], [0, 1])).toEqual([0, 1]);
        expect(placeAfterRemove([0, 1], [0])).toBeNull();
        expect(placeAfterRemove([0, 1, 4], [0, 1])).toBeNull();
        expect(placeAfterRemove([2], [0, 0])).toEqual([2]);
        expect(placeAfterRemove([3, 0], [1])).toEqual([2, 0]);
    });
});
