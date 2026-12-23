import { memoryBackend } from '@/utils/storage/idb';
import { flushStorage, setStorageBackend, WORLDS_KEY } from '@/utils/storage/storage-util';
import { testStorage } from '@/test/test-storage';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

function stored(): { id: string; name?: string }[] {
    return JSON.parse(testStorage.getItem(WORLDS_KEY) ?? 'null') as { id: string; name?: string }[];
}

/** A fresh store reading what the last one saved, as after a reload. */
function reload() {
    setActivePinia(createPinia());
    return useWorldStore();
}

describe('world library store', () => {
    beforeEach(() => {
        localStorage.clear();
        setActivePinia(createPinia());
    });

    it('always has the default world, valid and read-only, and never stores it', async () => {
        const store = useWorldStore();
        expect(store.entries).toEqual([
            { id: DEFAULT_WORLD_ID, name: 'Grimwild', description: testWorld.description, readOnly: true, problems: 0 }
        ]);
        expect(store.errorsOf(DEFAULT_WORLD_ID)).toEqual([]);
        expect(await store.saveWorld(DEFAULT_WORLD_ID, { ...testWorld, name: 'Changed' })).toBe(false);
        expect(store.remove(DEFAULT_WORLD_ID)).toBe(false);
        expect(store.worldById(DEFAULT_WORLD_ID)?.name).toBe('Grimwild');
        expect(testStorage.getItem(WORLDS_KEY)).toBeNull();
    });

    it('makes a new, empty world with an empty flow', () => {
        const store = useWorldStore();
        const id = store.create();
        expect(store.entries.map((entry) => entry.name)).toEqual(['Grimwild', 'Untitled World']);
        expect(store.worldById(id)).toMatchObject({
            id,
            name: 'Untitled World',
            steps: [{ id: 'step-1', blocks: [] }]
        });
        expect(stored()).toHaveLength(1);
    });

    it('duplicates a world under a new id, named "… (copy)"', () => {
        const store = useWorldStore();
        const id = store.duplicate(DEFAULT_WORLD_ID);
        expect(id).not.toBeNull();
        expect(id).not.toBe(DEFAULT_WORLD_ID);
        const copy = store.worldById(id ?? '');
        expect(copy?.name).toBe('Grimwild (copy)');
        expect(copy?.steps).toEqual(store.worldById(DEFAULT_WORLD_ID)?.steps);
        expect(store.entries.find((entry) => entry.id === id)?.readOnly).toBe(false);
        expect(store.duplicate('nope')).toBeNull();
    });

    it('numbers repeated copies, also when a copy is duplicated', () => {
        const store = useWorldStore();
        const nameOfCopy = (id: string) => store.worldById(store.duplicate(id) ?? '')?.name;
        expect(nameOfCopy(DEFAULT_WORLD_ID)).toBe('Grimwild (copy)');
        expect(nameOfCopy(DEFAULT_WORLD_ID)).toBe('Grimwild (copy 2)');
        for (const [name, next] of [
            ['Grimwild (copy)', 'Grimwild (copy 3)'],
            ['Grimwild (copy 2)', 'Grimwild (copy 4)']
        ])
            expect(nameOfCopy(store.entries.find((entry) => entry.name === name)?.id ?? '')).toBe(next);
    });

    it('imports a valid world, giving it a new id when its id is taken', () => {
        const store = useWorldStore();
        const own = store.importText(JSON.stringify({ ...testWorld, id: 'my-world', name: 'Mine' }));
        expect(own).toEqual({ ok: true, id: 'my-world' });
        const clash = store.importText(JSON.stringify(testWorld));
        expect(clash.ok).toBe(true);
        expect(clash.ok && clash.id).not.toBe(DEFAULT_WORLD_ID);
        expect(store.entries).toHaveLength(3);
    });

    it('numbers the name of a new or imported world when it is in use', () => {
        const store = useWorldStore();
        store.create();
        store.create();
        store.importText(JSON.stringify(testWorld));
        store.importText(JSON.stringify({ ...testWorld, id: 'other', name: 'Other (3)' }));
        store.importText(JSON.stringify({ ...testWorld, id: 'other-2', name: 'Other' }));
        expect(store.worldNames()).toEqual([
            'Grimwild',
            'Untitled World',
            'Untitled World (2)',
            'Grimwild (2)',
            'Other (3)',
            'Other (4)'
        ]);
        expect(store.worldNames(DEFAULT_WORLD_ID)).not.toContain('Grimwild');
    });

    it('refuses an invalid world file and says why', () => {
        const store = useWorldStore();
        expect(store.importText('{ nope')).toEqual({ ok: false, error: 'bad-json', errors: [] });
        const invalid = store.importText(JSON.stringify({ ...testWorld, id: 'bad', steps: 'none' }));
        expect(invalid.ok).toBe(false);
        expect(!invalid.ok && invalid.error).toBe('invalid');
        expect(!invalid.ok && invalid.errors[0]?.path).toBe('steps');
        expect(store.entries).toHaveLength(1);
    });

    it('saves a player world but not an unknown one', async () => {
        const store = useWorldStore();
        const id = store.create();
        expect(await store.saveWorld(id, { name: 'Renamed', id: 'ignored', steps: [] })).toBe(true);
        expect(store.worldById(id)?.name).toBe('Renamed');
        expect(stored()[0]).toMatchObject({ id, name: 'Renamed' });
        expect(await store.saveWorld('nope', {})).toBe(false);
    });

    it('gives a copy of a player world document to edit, never the default one', () => {
        const store = useWorldStore();
        const id = store.create();
        const document = store.editableDocument(id);
        expect(document).toMatchObject({ id, name: 'Untitled World' });
        if (document) document.name = 'Changed in the copy';
        expect(store.worldById(id)?.name).toBe('Untitled World');
        expect(store.editableDocument(DEFAULT_WORLD_ID)).toBeNull();
        expect(store.editableDocument('nope')).toBeNull();
    });

    it('deletes a world', () => {
        const store = useWorldStore();
        const keep = store.create();
        const gone = store.create();
        expect(store.remove(gone)).toBe(true);
        expect(store.worldById(gone)).toBeNull();
        expect(stored().map((world) => world.id)).toEqual([keep]);
        expect(store.has(gone)).toBe(false);
    });

    it('keeps the library across a reload', () => {
        const first = useWorldStore();
        const id = first.duplicate(DEFAULT_WORLD_ID) ?? '';
        const second = reload();
        expect(second.entries.map((entry) => entry.id)).toEqual([DEFAULT_WORLD_ID, id]);
        expect(second.worldById(id)?.name).toBe('Grimwild (copy)');
    });

    it('drops unreadable stored worlds and says so', () => {
        testStorage.setItem(
            WORLDS_KEY,
            JSON.stringify([{ id: 'ok-world', name: 'Fine' }, 'junk', { name: 'No id' }, { id: DEFAULT_WORLD_ID }])
        );
        const store = useWorldStore();
        expect(store.entries.map((entry) => entry.id)).toEqual([DEFAULT_WORLD_ID, 'ok-world']);
        expect(store.notice).toBe('invalid-library');
        expect(stored()).toEqual([{ id: 'ok-world', name: 'Fine' }]);

        testStorage.setItem(WORLDS_KEY, '{ not json');
        expect(reload().entries).toHaveLength(1);
    });

    it('loads a broken world as far as it can and keeps every problem', () => {
        const store = useWorldStore();
        const id = store.importText(JSON.stringify({ ...testWorld, id: 'half' }));
        expect(id.ok).toBe(true);
        const steps = JSON.parse(JSON.stringify(testWorld.steps)) as { blocks: unknown[] }[];
        steps[1].blocks[0] = { type: 'nope' };
        void store.saveWorld('half', { ...testWorld, steps });
        const errors = store.errorsOf('half');
        expect(errors.length).toBeGreaterThan(0);
        expect(store.worldById('half')?.steps).toHaveLength(testWorld.steps.length);
        expect(store.entries.find((entry) => entry.id === 'half')?.problems).toBe(errors.length);
        expect((store.rawOf('half') as { id: string }).id).toBe('half');
        expect(store.rawOf('nope')).toBeNull();
    });

    it('tells the player when the library could not be saved', async () => {
        const backend = memoryBackend();
        backend.write = () => Promise.reject(new DOMException('full', 'QuotaExceededError'));
        setStorageBackend(backend, true);
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const store = useWorldStore();
        const id = store.create();
        await flushStorage();
        store.dismissNotice();
        expect(await store.saveWorld(id, { ...testWorld, id, name: 'Changed' })).toBe(false);
        expect(store.notice).toBe('library-save-failed');
        vi.restoreAllMocks();
    });
});
