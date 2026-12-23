import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import { HISTORY_LIMIT } from './designer-history';
import { useDesignerStore } from './designer-store';
import { useWorldStore } from './world-store';

const WORLD = {
    schemaVersion: 1,
    id: 'w',
    name: 'World',
    lists: { fruit: { label: 'Fruit', items: ['apple', 'pear', 'plum'] } },
    paths: [{ id: 'p1', name: 'One' }],
    talents: [
        { id: 't1', name: 'First' },
        { id: 't2', name: 'Second', blocks: [{ type: 'text', body: 'Page' }] }
    ],
    steps: [
        {
            id: 'a',
            label: 'A',
            blocks: [
                { type: 'text', body: 'Top' },
                { type: 'frame', style: 'plain', blocks: [{ type: 'text', body: 'Inside' }] }
            ]
        },
        { id: 'b', label: 'B', blocks: [] },
        { id: 'c', label: 'C', blocks: [] }
    ]
};

const labels = (store: ReturnType<typeof useDesignerStore>) =>
    store.steps.map((step) => (step as { label: string }).label);

function opened() {
    const store = useDesignerStore();
    store.open('w');
    return store;
}

describe('designer undo', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
        setActivePinia(createPinia());
    });

    it('undoes and redoes each change as one step, and a new change clears redo', () => {
        const store = opened();
        expect(store.canUndo).toBe(false);
        store.setSetting('name', 'One');
        store.addStep('D');
        expect(store.canUndo).toBe(true);
        store.undo();
        expect(labels(store)).toEqual(['A', 'B', 'C']);
        expect(store.draft?.name).toBe('One');
        expect(store.canRedo).toBe(true);
        store.redo();
        expect(labels(store)).toEqual(['A', 'B', 'C', 'D']);
        store.undo();
        store.setSetting('name', 'Other');
        expect(store.canRedo).toBe(false);
        store.undo();
        store.undo();
        expect(store.draft?.name).toBe('World');
        expect(store.canUndo).toBe(false);
        store.undo();
        expect(store.draft?.name).toBe('World');
    });

    it('adds no step for a change that leaves the text the same', () => {
        const store = opened();
        store.setSetting('name', 'World');
        expect(store.canUndo).toBe(false);
    });

    it('keeps at most 100 steps', () => {
        const store = opened();
        for (let i = 0; i < HISTORY_LIMIT + 20; i++) store.setSetting('name', `N${i}`);
        for (let i = 0; i < HISTORY_LIMIT + 20; i++) store.undo();
        expect(store.draft?.name).toBe(`N${19}`);
        expect(store.canUndo).toBe(false);
    });

    it('makes one step of a group, and of typing between begin and end', () => {
        const store = opened();
        store.group(() => {
            store.setSetting('name', 'X');
            store.setSetting('description', 'Y');
        });
        store.undo();
        expect(store.draft?.name).toBe('World');
        expect(store.canUndo).toBe(false);

        store.beginGroup();
        'abc'.split('').forEach((_, i) => store.setSetting('name', 'abc'.slice(0, i + 1)));
        store.endGroup();
        store.setSetting('name', 'later');
        store.undo();
        expect(store.draft?.name).toBe('abc');
        store.undo();
        expect(store.draft?.name).toBe('World');
    });

    it('leaves no entry for a step that ends where it began, and undo ends an open step', () => {
        const store = opened();
        store.beginGroup();
        store.setSetting('name', 'X');
        store.setSetting('name', 'World');
        store.endGroup();
        expect(store.canUndo).toBe(false);

        store.beginGroup();
        store.setSetting('name', 'Y');
        store.undo();
        expect(store.draft?.name).toBe('World');
        store.setSetting('name', 'Z');
        store.undo();
        expect(store.draft?.name).toBe('World');
    });

    it('clears on open and close, keeps through Save, and compares with the saved text', async () => {
        const store = opened();
        store.setSetting('name', 'Saved');
        expect(await store.save()).toBe(true);
        expect(store.dirty).toBe(false);
        expect(store.canUndo).toBe(true);
        store.undo();
        expect(store.dirty).toBe(true);
        store.redo();
        expect(store.dirty).toBe(false);
        store.close();
        expect(store.canUndo).toBe(false);
        expect(store.canRedo).toBe(false);
        store.open('w');
        store.setSetting('name', 'Again');
        store.open('w');
        expect(store.canUndo).toBe(false);
    });

    it("clears when another tab's save is taken over", async () => {
        const store = opened();
        store.setSetting('name', 'Mine');
        await store.save();
        store.setSetting('description', 'Unsaved');
        store.undo();
        expect(store.dirty).toBe(false);
        expect(store.canRedo).toBe(true);
        const worlds = useWorldStore();
        await worlds.saveWorld('w', { ...WORLD, name: 'Theirs' });
        await nextTick();
        // The draft was clean, so it follows the library, and its history goes.
        expect(store.draft?.name).toBe('Theirs');
        expect(store.canUndo).toBe(false);
        expect(store.canRedo).toBe(false);
    });

    it('does nothing in Test mode', () => {
        const store = opened();
        store.setSetting('name', 'X');
        store.setMode('test');
        expect(store.canUndo).toBe(false);
        store.undo();
        expect(store.draft?.name).toBe('X');
        store.setMode('edit');
        expect(store.canUndo).toBe(true);
    });

    it('keeps the shown step, and moves to the nearest one when it is gone', () => {
        const store = opened();
        store.addStep('D');
        expect(store.stepIndex).toBe(3);
        store.selectStep(1);
        store.undo();
        expect(store.stepIndex).toBe(1);
        store.redo();
        store.selectStep(3);
        store.undo();
        expect(store.stepIndex).toBe(2);
    });

    it('keeps a selected block that still exists, including in a frame, and drops one that is gone', () => {
        const store = opened();
        store.selectBlock([1, 0]);
        store.updateBlock([1, 0], { type: 'text', body: 'Changed' });
        store.undo();
        expect(store.selection).toEqual({ kind: 'block', path: [1, 0] });
        store.addBlock('text');
        store.selectBlock([1, 1]);
        expect(store.selection).toEqual({ kind: 'block', path: [1, 1] });
        store.undo();
        expect(store.selection).toBeNull();
        store.selectBlock([1]);
        store.redo();
        expect(store.selection).toEqual({ kind: 'block', path: [1] });
    });

    it('drops a block selection whose block the redo removes', () => {
        const store = opened();
        store.removeBlock([1]);
        store.undo();
        store.selectBlock([1, 0]);
        store.redo();
        expect(store.selection).toBeNull();
    });

    it('repairs the talent page and talent selection', () => {
        const store = opened();
        store.removeTalent(1);
        store.selectTalentPage(1);
        store.undo();
        expect(store.view).toBe('talent');
        expect(store.talentIndex).toBe(1);
        store.redo();
        expect(store.view).toBe('step');
        expect(store.talentIndex).toBe(-1);
    });

    it('repairs a selected list and its item', () => {
        const store = opened();
        store.selectList('fruit');
        store.selectListItem('fruit', 2);
        store.removeListItem('fruit', 2);
        store.selectListItem('fruit', 1);
        store.undo();
        expect(store.selection).toEqual({ kind: 'list', id: 'fruit', item: 1 });
        store.redo();
        store.selectListItem('fruit', 1);
        store.removeList('fruit');
        store.undo();
        store.selectListItem('fruit', 1);
        store.redo();
        expect(store.selection).toBeNull();
    });

    it('selects a remaining item in the Data view after a path is undone away', () => {
        const store = opened();
        store.setPanel('data');
        store.addData('path', 'Two');
        expect(store.selection).toEqual({ kind: 'path', index: 1 });
        store.undo();
        expect(store.selection).toEqual({ kind: 'path', index: 0 });
    });
});
