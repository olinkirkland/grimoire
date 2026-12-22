import i18n from '@/i18n/locale';
import { router } from '@/router';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { useDesignerStore } from '@/store/designer-store';
import { memoryBackend } from '@/utils/idb';
import {
    CHARACTERS_KEY,
    itemKey,
    LAST_PAGES_KEY,
    loadStorage,
    setStorageBackend,
    WORLDS_KEY
} from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, type App } from 'vue';
import { RouterView } from 'vue-router';

// What is open here gets changed in another tab: the database changes, and this tab reads it when shown again.

const CHARACTER = itemKey(CHARACTERS_KEY, 'sample-ilsa');
const PAGE = itemKey(LAST_PAGES_KEY, 'sample-ilsa');
const WORLD = itemKey(WORLDS_KEY, 'mine');
let app: App;
let data: Map<string, unknown>;

const stored = (value: unknown) => JSON.stringify({ order: 1, value });
const find = (selector: string) => document.body.querySelector<HTMLElement>(selector);
const showTab = () => document.dispatchEvent(new Event('visibilitychange'));

async function mountAt(path: string) {
    const root = document.body.appendChild(document.createElement('div'));
    app = createApp({ render: () => h(RouterView) });
    app.use(i18n).use(router).mount(root);
    await router.push(path);
}

describe('deleted in another tab', () => {
    beforeEach(async () => {
        const backend = memoryBackend();
        data = backend.data;
        data.set(CHARACTER, stored(sampleCharacter()));
        data.set(WORLD, stored({ ...testWorld, id: 'mine' }));
        setStorageBackend(backend);
        await loadStorage();
        setActivePinia(createPinia());
    });
    afterEach(async () => {
        await router.push('/');
        app.unmount();
        document.body.innerHTML = '';
    });

    it('the character in hand: goes Home and says so, without bringing it back', async () => {
        const store = useCharacterStore();
        store.select('sample-ilsa');
        await mountAt('/create/step/heritage');
        await vi.waitFor(() => expect(data.has(PAGE)).toBe(true), { timeout: 10000 });
        data.delete(CHARACTER);
        data.delete(PAGE);
        showTab();
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'));
        await vi.waitFor(() => expect(find('[data-character-notice]')?.textContent).toContain('another tab'));
        expect(store.characters).toEqual([]);
        expect([...data.keys()].filter((key) => key.endsWith('/sample-ilsa'))).toEqual([]);
    }, 15000);

    it("a change to the open character's last page is not answered with this tab's page", async () => {
        const store = useCharacterStore();
        store.select('sample-ilsa');
        await mountAt('/create/step/heritage');
        await vi.waitFor(() => expect(data.has(PAGE)).toBe(true), { timeout: 10000 });
        const page = stored({ kind: 'done', id: 'done' });
        data.set(PAGE, page);
        const changed = sampleCharacter();
        data.set(CHARACTER, stored({ ...changed, fields: { ...changed.fields, 'identity.name': 'Renamed' } }));
        showTab();
        await vi.waitFor(() => expect(store.character.fields['identity.name']).toBe('Renamed'));
        await new Promise((resolve) => setTimeout(resolve, 20));
        expect(data.get(PAGE)).toBe(page);
        expect(router.currentRoute.value.path).toBe('/create/step/heritage');
    }, 15000);

    it('the system in the World Designer: says so, keeps the draft, and refuses to save it', async () => {
        await mountAt('/designer/mine');
        await vi.waitFor(() => expect(find('[data-designer-bar]')).not.toBeNull(), { timeout: 10000 });
        const designer = useDesignerStore();
        designer.setSetting('name', 'Draft');
        data.delete(WORLD);
        showTab();
        await vi.waitFor(() => expect(find('[data-deleted-elsewhere]')).not.toBeNull());
        expect(designer.loaded?.world.name).toBe('Draft');
        find('[data-deleted-elsewhere] [data-modal-close]')?.click();
        await vi.waitFor(() => expect(find('[data-deleted-elsewhere]')).toBeNull());
        find('[data-action="save-world"]')?.click();
        await vi.waitFor(() => expect(find('[data-deleted-elsewhere]')).not.toBeNull());
        expect(find('[data-save-failed]')).toBeNull();
        expect(data.has(WORLD)).toBe(false);
        designer.close();
    }, 15000);
});
