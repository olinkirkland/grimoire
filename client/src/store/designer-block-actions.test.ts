import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDesignerStore } from './designer-store';

const WORLD = {
    schemaVersion: 1,
    id: 'mine',
    name: 'Mine',
    paths: [],
    talents: [],
    steps: [
        {
            id: 'one',
            label: 'One',
            blocks: [
                { type: 'text', body: 'A' },
                { type: 'frame', style: 'plain', blocks: [{ type: 'text', body: 'X' }] }
            ]
        }
    ]
};

const stored = (store: ReturnType<typeof useDesignerStore>) =>
    (store.steps[0] as { blocks: { type: string; body?: string; blocks?: { body: string }[] }[] }).blocks.map(
        (block) => (block.type === 'frame' ? block.blocks?.map((inner) => inner.body) : block.body)
    );

describe('designer block actions with frames', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
        setActivePinia(createPinia());
    });

    it('drags a selected block into a frame and back out, the selection following it', () => {
        const store = useDesignerStore();
        store.open('mine');
        store.selectBlock([0]);
        store.transferBlock({ list: [], index: 0 }, { list: [1], index: 1 });
        expect(stored(store)).toEqual([['X', 'A']]);
        expect(store.selection).toMatchObject({ kind: 'block', path: [0, 1] });
        store.transferBlock({ list: [0], index: 1 }, { list: [], index: 0 });
        expect(stored(store)).toEqual(['A', ['X']]);
        expect(store.selection).toEqual({ kind: 'block', path: [0] });
    });

    it('adds, edits and removes blocks inside the frame of the selected block', () => {
        const store = useDesignerStore();
        store.open('mine');
        store.selectBlock([1, 0]);
        store.updateBlock([1, 0], { type: 'text', body: 'Y' });
        store.addBlock('text');
        expect(stored(store)[1]).toHaveLength(2);
        expect(store.selection).toMatchObject({ path: [1, 1] });
        store.removeBlock([1, 1]);
        expect(stored(store)).toEqual(['A', ['Y']]);
        expect(store.selection?.kind).not.toBe('block');
    });

    it('adds a dropped palette block at its spot in the step and selects it', () => {
        const store = useDesignerStore();
        store.open('mine');
        store.dropBlock('text', { list: [], index: 1 });
        expect(stored(store)).toEqual(['A', expect.any(String), ['X']]);
        expect(store.selection).toEqual({ kind: 'block', path: [1] });
        store.dropBlock('text', { list: [], index: 0 });
        expect(stored(store)).toHaveLength(4);
        expect(store.selection).toEqual({ kind: 'block', path: [0] });
    });

    it('adds a dropped palette block inside a frame and selects it', () => {
        const store = useDesignerStore();
        store.open('mine');
        store.dropBlock('text', { list: [1], index: 0 });
        const frame = stored(store)[1] as string[];
        expect(frame).toHaveLength(2);
        expect(frame[1]).toBe('X');
        expect(store.selection).toEqual({ kind: 'block', path: [1, 0] });
    });

    it('nests dropped frames no deeper than the limit, and refuses a spot out of range', () => {
        const store = useDesignerStore();
        store.open('mine');
        store.dropBlock('frame', { list: [1], index: 0 });
        expect(store.selection).toEqual({ kind: 'block', path: [1, 0] });
        store.dropBlock('frame', { list: [1, 0], index: 0 });
        expect(store.selection).toEqual({ kind: 'block', path: [1, 0, 0] });
        const before = store.draft;
        store.dropBlock('frame', { list: [1, 0, 0], index: 0 });
        store.dropBlock('text', { list: [], index: 9 });
        expect(store.draft).toBe(before);
        store.dropBlock('text', { list: [1, 0, 0], index: 0 });
        expect(store.selection).toEqual({ kind: 'block', path: [1, 0, 0, 0] });
    });

    it('drags a frame with its blocks into another frame, the selection inside it following', () => {
        const store = useDesignerStore();
        store.open('mine');
        store.dropBlock('frame', { list: [], index: 0 });
        store.selectBlock([2, 0]);
        store.transferBlock({ list: [], index: 2 }, { list: [0], index: 0 });
        expect(store.selection).toEqual({ kind: 'block', path: [0, 0, 0] });
        store.removeBlock([0]);
        expect(store.selection).toBeNull();
        expect(stored(store)).toEqual(['A']);
    });
});
