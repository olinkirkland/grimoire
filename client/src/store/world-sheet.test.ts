import { flushStorage } from '@/utils/storage/storage-util';
import { documentText } from '@/utils/designer/designer-draft';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { useDesignerStore } from './designer-store';
import { DEFAULT_WORLD_ID, useWorldStore } from './world-store';

// The World Designer shows nothing of the sheet yet, so nothing it or the library does may lose it.
describe('the sheet of a world in the library', () => {
    beforeEach(() => {
        localStorage.clear();
        setActivePinia(createPinia());
    });

    const sheetOf = (id: string) => (useWorldStore().rawOf(id) as { sheet?: unknown } | null)?.sheet;

    it('is copied when the world is duplicated', () => {
        const id = useWorldStore().duplicate(DEFAULT_WORLD_ID) ?? '';
        expect(sheetOf(id)).toEqual(testWorld.sheet);
        expect(useWorldStore().worldById(id)?.sheet).toEqual(testWorld.sheet);
    });

    it('is kept when the world is opened, changed and saved in the World Designer, and after a reload', async () => {
        const id = useWorldStore().duplicate(DEFAULT_WORLD_ID) ?? '';
        const designer = useDesignerStore();
        designer.open(id);
        designer.setSetting('name', 'Renamed');
        designer.addStep('New step');
        expect(await designer.save()).toBeTruthy();
        expect(sheetOf(id)).toEqual(testWorld.sheet);

        await flushStorage();
        setActivePinia(createPinia());
        expect(useWorldStore().worldById(id)).toMatchObject({ name: 'Renamed', sheet: testWorld.sheet });
    });

    it('is kept when the world is exported and imported again', () => {
        const store = useWorldStore();
        const id = store.duplicate(DEFAULT_WORLD_ID) ?? '';
        const result = store.importText(documentText(store.rawOf(id) as Parameters<typeof documentText>[0]));
        expect(result.ok).toBe(true);
        if (result.ok) expect(sheetOf(result.id)).toEqual(testWorld.sheet);
    });
});
