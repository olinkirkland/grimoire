import { ACTIVE_WORLD_KEY, WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

function stored(): { id: string; name?: string }[] {
    return JSON.parse(localStorage.getItem(WORLDS_KEY) ?? 'null') as { id: string; name?: string }[];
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

    it('always has the default world, active and read-only, and never stores it', () => {
        const store = useWorldStore();
        expect(store.entries).toEqual([
            { id: DEFAULT_WORLD_ID, name: 'Grimwild (Default)', readOnly: true, problems: 0 }
        ]);
        expect(store.world.id).toBe(DEFAULT_WORLD_ID);
        expect(store.isValid).toBe(true);
        expect(store.saveWorld(DEFAULT_WORLD_ID, { ...testWorld, name: 'Changed' })).toBe(false);
        expect(store.remove(DEFAULT_WORLD_ID)).toBe(false);
        expect(store.world.name).toBe('Grimwild (Default)');
        expect(localStorage.getItem(WORLDS_KEY)).toBeNull();
    });

    it('makes a new, empty world that can be active and shows an empty flow', () => {
        const store = useWorldStore();
        const id = store.create();
        expect(store.entries.map((entry) => entry.name)).toEqual(['Grimwild (Default)', 'Untitled World']);
        expect(store.setActive(id)).toBe(true);
        expect(store.world).toMatchObject({ id, name: 'Untitled World', steps: [{ id: 'step-1', blocks: [] }] });
        expect(stored()).toHaveLength(1);
        expect(localStorage.getItem(ACTIVE_WORLD_KEY)).toBe(id);
    });

    it('duplicates a world under a new id, named "… (copy)"', () => {
        const store = useWorldStore();
        const id = store.duplicate(DEFAULT_WORLD_ID);
        expect(id).not.toBeNull();
        expect(id).not.toBe(DEFAULT_WORLD_ID);
        const copy = store.worldById(id ?? '');
        expect(copy?.name).toBe('Grimwild (Default) (copy)');
        expect(copy?.steps).toEqual(store.worldById(DEFAULT_WORLD_ID)?.steps);
        expect(store.entries.find((entry) => entry.id === id)?.readOnly).toBe(false);
        expect(store.duplicate('nope')).toBeNull();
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

    it('refuses an invalid world file and says why', () => {
        const store = useWorldStore();
        expect(store.importText('{ nope')).toEqual({ ok: false, error: 'bad-json', errors: [] });
        const invalid = store.importText(JSON.stringify({ ...testWorld, id: 'bad', steps: 'none' }));
        expect(invalid.ok).toBe(false);
        expect(!invalid.ok && invalid.error).toBe('invalid');
        expect(!invalid.ok && invalid.errors[0]?.path).toBe('steps');
        expect(store.entries).toHaveLength(1);
    });

    it('saves a player world but not an unknown one', () => {
        const store = useWorldStore();
        const id = store.create();
        expect(store.saveWorld(id, { name: 'Renamed', id: 'ignored', steps: [] })).toBe(true);
        expect(store.worldById(id)?.name).toBe('Renamed');
        expect(stored()[0]).toMatchObject({ id, name: 'Renamed' });
        expect(store.saveWorld('nope', {})).toBe(false);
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

    it('deletes a world; deleting the active one makes the default active', () => {
        const store = useWorldStore();
        const keep = store.create();
        const gone = store.create();
        store.setActive(gone);
        expect(store.remove(gone)).toBe(true);
        expect(store.world.id).toBe(DEFAULT_WORLD_ID);
        expect(localStorage.getItem(ACTIVE_WORLD_KEY)).toBe(DEFAULT_WORLD_ID);
        expect(stored().map((world) => world.id)).toEqual([keep]);
        expect(store.has(gone)).toBe(false);
    });

    it('keeps the library and the active world across a reload', () => {
        const first = useWorldStore();
        const id = first.duplicate(DEFAULT_WORLD_ID) ?? '';
        first.setActive(id);
        const second = reload();
        expect(second.entries.map((entry) => entry.id)).toEqual([DEFAULT_WORLD_ID, id]);
        expect(second.world.id).toBe(id);
    });

    it('drops unreadable stored worlds, says so, and falls back to the default when the active one is gone', () => {
        localStorage.setItem(
            WORLDS_KEY,
            JSON.stringify([{ id: 'ok-world', name: 'Fine' }, 'junk', { name: 'No id' }, { id: DEFAULT_WORLD_ID }])
        );
        localStorage.setItem(ACTIVE_WORLD_KEY, 'missing');
        const store = useWorldStore();
        expect(store.entries.map((entry) => entry.id)).toEqual([DEFAULT_WORLD_ID, 'ok-world']);
        expect(store.notice).toBe('invalid-library');
        expect(store.world.id).toBe(DEFAULT_WORLD_ID);
        expect(stored()).toEqual([{ id: 'ok-world', name: 'Fine' }]);

        localStorage.setItem(WORLDS_KEY, '{ not json');
        expect(reload().entries).toHaveLength(1);
    });

    it('can make a broken world active: it loads what it can and keeps every problem', () => {
        const store = useWorldStore();
        const id = store.importText(JSON.stringify({ ...testWorld, id: 'half' }));
        expect(id.ok).toBe(true);
        const steps = JSON.parse(JSON.stringify(testWorld.steps)) as { blocks: unknown[] }[];
        steps[1].blocks[0] = { type: 'nope' };
        store.saveWorld('half', { ...testWorld, steps });
        store.setActive('half');
        expect(store.isValid).toBe(false);
        expect(store.errors.length).toBeGreaterThan(0);
        expect(store.world.steps).toHaveLength(testWorld.steps.length);
        expect(store.entries.find((entry) => entry.id === 'half')?.problems).toBe(store.errors.length);
        expect((store.raw as { id: string }).id).toBe('half');
    });
});
