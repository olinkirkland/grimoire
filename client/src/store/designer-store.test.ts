import { memoryBackend } from '@/utils/storage/idb';
import {
    CHARACTERS_KEY,
    flushStorage,
    readItem,
    setStorageBackend,
    TEST_CHARACTERS_KEY,
    WORLDS_KEY,
    writeItem
} from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDesignerStore } from './designer-store';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

const BROKEN = {
    schemaVersion: 1,
    id: 'broken',
    name: 'Broken',
    lists: {},
    paths: 'none',
    talents: [],
    steps: [
        { id: 'a', label: 'A', blocks: [{ type: 'text', body: 'Hello' }, { type: 'text' }] },
        { id: 'b', label: 'B', blocks: [] },
        { id: 'c', label: 'C', blocks: [] }
    ]
};

const labels = (store: ReturnType<typeof useDesignerStore>) =>
    store.steps.map((step) => (step as { label: string }).label);

describe('designer store', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([BROKEN]));
        setActivePinia(createPinia());
    });

    it('opens a player world as a draft, but never the default or an unknown world', () => {
        const store = useDesignerStore();
        expect(store.open(DEFAULT_WORLD_ID)).toBe('read-only');
        expect(store.draft).toBeNull();
        expect(store.open('nope')).toBe('missing');
        expect(store.open('broken')).toBe('ok');
        expect(store.stepIndex).toBe(0);
        expect(store.dirty).toBe(false);
        expect(store.loaded?.errors.length).toBeGreaterThan(0);
        expect(store.loaded?.world.steps.map((step) => step.id)).toEqual(['a', 'b', 'c']);
    });

    it('tracks unsaved changes against the last save, and stores only on Save', async () => {
        const store = useDesignerStore();
        const worlds = useWorldStore();
        store.open('broken');
        store.setSetting('name', 'Renamed');
        expect(store.dirty).toBe(true);
        expect(worlds.worldById('broken')?.name).toBe('Broken');
        store.setSetting('name', 'Broken');
        expect(store.dirty).toBe(false);
        store.setSetting('name', 'Renamed');
        expect(await store.save()).toBe(true);
        expect(store.dirty).toBe(false);
        expect(worlds.worldById('broken')?.name).toBe('Renamed');
        // A half-finished world saves as it is, problems and all.
        expect(JSON.parse(testStorage.getItem(WORLDS_KEY) ?? '[]')[0]).toMatchObject({ paths: 'none' });
        expect(store.open('broken')).toBe('ok');
        expect(store.loaded?.world.name).toBe('Renamed');
    });

    it('keeps the draft unsaved when the write fails', async () => {
        const backend = memoryBackend();
        backend.write = () => Promise.reject(new DOMException('full', 'QuotaExceededError'));
        setStorageBackend(backend, true);
        testStorage.setItem(WORLDS_KEY, JSON.stringify([BROKEN]));
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const store = useDesignerStore();
        store.open('broken');
        store.setSetting('name', 'Renamed');
        expect(await store.save()).toBe(false);
        expect(store.dirty).toBe(true);
        expect(useWorldStore().notice).toBe('library-save-failed');
        vi.restoreAllMocks();
    });

    it('marks saved only what Save stored: an edit made while the write is pending stays unsaved', async () => {
        const backend = memoryBackend();
        let release = () => {};
        const gate = new Promise<void>((resolve) => (release = resolve));
        const write = backend.write;
        backend.write = async (changes) => {
            await gate;
            return write(changes);
        };
        setStorageBackend(backend, true);
        testStorage.setItem(WORLDS_KEY, JSON.stringify([BROKEN]));
        const store = useDesignerStore();
        store.open('broken');
        store.setSetting('name', 'Renamed');
        const saving = store.save();
        expect(store.dirty).toBe(true);
        store.setSetting('name', 'Renamed again');
        release();
        expect(await saving).toBe(true);
        expect(store.dirty).toBe(true);
        expect(useWorldStore().worldById('broken')?.name).toBe('Renamed');
        expect(await store.save()).toBe(true);
        expect(store.dirty).toBe(false);
    });

    it("sets the world's Default Theme in the draft, saved with the world", async () => {
        const store = useDesignerStore();
        const worlds = useWorldStore();
        store.open('broken');
        store.setTheme('woodland');
        expect(store.draft?.theme).toBe('woodland');
        expect(store.dirty).toBe(true);
        expect(await store.save()).toBe(true);
        expect(JSON.parse(testStorage.getItem(WORLDS_KEY) ?? '[]')[0].theme).toBe('woodland');
        expect(worlds.worldById('broken')?.theme).toBe('woodland');
    });

    it('numbers the names of new and renamed steps, and the name of the world, when they are in use', () => {
        const store = useDesignerStore();
        store.open('broken');
        store.addStep('a');
        store.addStep('A');
        expect(labels(store)).toEqual(['A', 'B', 'C', 'a (2)', 'A (3)']);
        store.renameStep(1, 'A');
        store.settleStepName(1);
        store.settleStepName(2);
        expect(labels(store)).toEqual(['A', 'A (4)', 'C', 'a (2)', 'A (3)']);
        store.setSetting('name', 'Grimwild');
        store.settleWorldName();
        expect(store.draft?.name).toBe('Grimwild (2)');
        // The name it has in the library is its own to keep.
        store.setSetting('name', 'Broken');
        store.settleWorldName();
        expect(store.draft?.name).toBe('Broken');
    });

    it('adds, renames, reorders and removes steps, keeping the shown step in view', () => {
        const store = useDesignerStore();
        store.open('broken');
        store.addStep('New step');
        expect(labels(store)).toEqual(['A', 'B', 'C', 'New step']);
        expect((store.steps[3] as { id: string }).id).toMatch(/^new-step-[a-z0-9]{4}$/);
        expect(store.stepIndex).toBe(3);
        store.renameStep(3, 'D');
        store.moveStep(3, -1);
        expect(labels(store)).toEqual(['A', 'B', 'D', 'C']);
        expect(store.stepIndex).toBe(2);
        store.moveStep(1, 1);
        expect(labels(store)).toEqual(['A', 'D', 'B', 'C']);
        expect(store.stepIndex).toBe(1);
        store.selectStep(3);
        store.removeStep(3);
        expect(labels(store)).toEqual(['A', 'D', 'B']);
        expect(store.stepIndex).toBe(2);
        store.removeStep(0);
        expect(store.stepIndex).toBe(1);
        store.removeStep(0);
        store.removeStep(0);
        expect(store.steps).toEqual([]);
        expect(store.stepIndex).toBe(-1);
        expect(store.dirty).toBe(true);
    });

    it('holds the test answers in Test mode only, and never as part of the draft', () => {
        const store = useDesignerStore();
        store.open('broken');
        store.setMode('test');
        store.writeTestField('identity.name', 'Ilsa');
        expect(store.testFields).toEqual({ 'identity.name': 'Ilsa' });
        store.writeTestField('identity.name', '');
        expect(store.testFields).toEqual({});
        store.writeTestField('identity.name', 'Ilsa');
        store.setMode('edit');
        expect(store.testFields).toEqual({});
        expect(store.dirty).toBe(false);
    });

    it('has no Test mode in Data: opening it switches to Edit', () => {
        const store = useDesignerStore();
        store.open('broken');
        store.setMode('test');
        store.writeTestField('identity.name', 'Ilsa');
        store.setPanel('sheet');
        expect(store.mode).toBe('test');
        store.setPanel('data');
        expect(store.mode).toBe('edit');
        expect(store.testFields).toEqual({});
        store.setMode('test');
        expect(store.mode).toBe('edit');
        store.setPanel('steps');
        store.setMode('test');
        expect(store.mode).toBe('test');
    });

    describe('the test character', () => {
        const block = (bind: string) => ({ type: 'text-field', label: bind, bind });
        const world = (id: string, ...binds: string[]) => ({
            schemaVersion: 1,
            id,
            name: id,
            lists: {},
            paths: [],
            talents: [],
            steps: [{ id: 'a', label: 'A', blocks: binds.map(block) }]
        });
        const saved = (id = 'mine') => readItem(TEST_CHARACTERS_KEY, id)?.value;
        const reload = () => {
            setActivePinia(createPinia());
            return useDesignerStore();
        };
        function openTest(id = 'mine', store = useDesignerStore()) {
            store.open(id);
            store.setMode('test');
            return store;
        }

        beforeEach(() => {
            testStorage.setItem(WORLDS_KEY, JSON.stringify([world('mine', 'name', 'motto'), world('other', 'name')]));
            setActivePinia(createPinia());
        });

        it('is kept per world, across modes, worlds and reloads, until it is reset', () => {
            const store = openTest();
            store.writeTestField('name', 'Ilsa');
            store.setMode('edit');
            expect(store.testFields).toEqual({});
            store.setMode('test');
            expect(store.testFields).toEqual({ name: 'Ilsa' });
            openTest('other', store);
            expect(store.testFields).toEqual({});
            store.writeTestField('name', 'Zed');

            const after = openTest('mine', reload());
            expect(after.testFields).toEqual({ name: 'Ilsa' });
            after.resetTest();
            expect(openTest('mine', reload()).testFields).toEqual({});
            expect(openTest('other', reload()).testFields).toEqual({ name: 'Zed' });
            expect(testStorage.getItem(CHARACTERS_KEY)).toBeNull();
        });

        it('loses the answers that no longer fit once Test is opened, for good', () => {
            const store = openTest();
            store.writeTestField('name', 'Ilsa');
            store.writeTestField('motto', 'Onward');
            store.setMode('edit');
            store.removeBlock([1]);
            expect(saved()).toEqual({ name: 'Ilsa', motto: 'Onward' });
            store.setMode('test');
            expect(store.testFields).toEqual({ name: 'Ilsa' });
            expect(saved()).toEqual({ name: 'Ilsa' });
            store.setMode('edit');
            store.undo();
            store.setMode('test');
            expect(store.testFields).toEqual({ name: 'Ilsa' });
        });

        it('leaves out malformed answers', () => {
            void writeItem(TEST_CHARACTERS_KEY, 'mine', { name: { plus: 3 }, motto: 'Onward' });
            void writeItem(TEST_CHARACTERS_KEY, 'other', 'nonsense');
            expect(openTest().testFields).toEqual({ motto: 'Onward' });
            expect(openTest('other').testFields).toEqual({});
            expect(saved('other')).toEqual({});
        });

        it('goes with its world, and is not saved again after that', async () => {
            const store = openTest();
            store.writeTestField('name', 'Ilsa');
            useWorldStore().remove('mine');
            expect(saved()).toBeUndefined();
            store.writeTestField('name', 'Zed');
            await flushStorage();
            expect(saved()).toBeUndefined();
        });

        it('says so when it could not be saved', async () => {
            const store = openTest();
            vi.spyOn(console, 'error').mockImplementation(() => {});
            const failing = memoryBackend();
            failing.write = () => Promise.reject(new Error('full'));
            setStorageBackend(failing, true);
            store.writeTestField('name', 'Ilsa');
            await vi.waitFor(() => expect(store.testSaveFailed).toBe(true));
            expect(store.testFields).toEqual({ name: 'Ilsa' });
            vi.restoreAllMocks();
        });
    });

    it('selects blocks within the shown step and replaces one', () => {
        const store = useDesignerStore();
        store.open('broken');
        store.selectBlock([1]);
        store.updateBlock([1], { type: 'text', body: 'Fixed' });
        expect((store.steps[0] as { blocks: unknown[] }).blocks[1]).toEqual({ type: 'text', body: 'Fixed' });
        store.selectStep(1);
        expect(store.selection).toBeNull();
        store.selectBlock([0]);
        store.selectStep(2);
        expect(store.selection).toBeNull();
    });

    it('switches the left panel between Steps and Data, each with its own selection', () => {
        const store = useDesignerStore();
        store.open('broken');
        expect(store.panel).toBe('steps');
        store.selectStep(1);
        store.selectBlock([0]);
        store.setPanel('data');
        expect(store.panel).toBe('data');
        expect(store.view).toBe('catalog');
        expect(store.selection).toBeNull();
        expect(store.blockOwner).toBeNull();
        store.selectList('words');
        expect(store.selection).toEqual({ kind: 'list', id: 'words' });
        store.setPanel('steps');
        expect(store.view).toBe('step');
        expect(store.stepIndex).toBe(1);
        expect(store.selection).toBeNull();
        store.close();
        expect(store.panel).toBe('steps');
    });

    it('drags a step to a new place, keeping the shown step in view', () => {
        const store = useDesignerStore();
        store.open('broken');
        store.selectStep(1);
        store.reorderStep(0, 2);
        expect(labels(store)).toEqual(['B', 'C', 'A']);
        expect(store.stepIndex).toBe(0);
        store.reorderStep(2, 0);
        expect(labels(store)).toEqual(['A', 'B', 'C']);
        expect(store.stepIndex).toBe(1);
        store.reorderStep(1, 1);
        expect(labels(store)).toEqual(['A', 'B', 'C']);
    });

    it('adds a default block after the selected one (or at the end) and selects it', () => {
        const store = useDesignerStore();
        store.open('broken');
        const blocks = () => (store.steps[0] as { blocks: { type: string }[] }).blocks.map((block) => block.type);
        store.addBlock('tracker');
        expect(blocks()).toEqual(['text', 'text', 'tracker']);
        expect(store.selection).toEqual({ kind: 'block', path: [2] });
        store.selectBlock([0]);
        store.addBlock('text-field');
        expect(blocks()).toEqual(['text', 'text-field', 'text', 'tracker']);
        expect(store.selection).toEqual({ kind: 'block', path: [1] });
        expect(store.dirty).toBe(true);
    });

    it('moves and removes blocks, keeping the selection on the same block', () => {
        const store = useDesignerStore();
        store.open('broken');
        const bodies = () =>
            (store.steps[0] as { blocks: { body?: string }[] }).blocks.map((block) => block.body ?? '-');
        store.selectBlock([0]);
        store.moveBlock(0, 1);
        expect(bodies()).toEqual(['-', 'Hello']);
        expect(store.selection).toEqual({ kind: 'block', path: [1] });
        store.moveBlock(1, 1);
        expect(bodies()).toEqual(['-', 'Hello']);
        store.removeBlock([0]);
        expect(bodies()).toEqual(['Hello']);
        expect(store.selection).toEqual({ kind: 'block', path: [0] });
        store.removeBlock([0]);
        expect(bodies()).toEqual([]);
        expect(store.selection).toBeNull();
    });

    it('drags a block to a new place, the selection following it', () => {
        const store = useDesignerStore();
        store.open('broken');
        store.addBlock('tracker');
        const types = () => (store.steps[0] as { blocks: { type: string }[] }).blocks.map((block) => block.type);
        expect(types()).toEqual(['text', 'text', 'tracker']);
        store.reorderBlock(2, 0);
        expect(types()).toEqual(['tracker', 'text', 'text']);
        expect(store.selection).toEqual({ kind: 'block', path: [0] });
        store.selectBlock([1]);
        store.reorderBlock(0, 2);
        expect(types()).toEqual(['text', 'text', 'tracker']);
        expect(store.selection).toEqual({ kind: 'block', path: [0] });
    });
});
