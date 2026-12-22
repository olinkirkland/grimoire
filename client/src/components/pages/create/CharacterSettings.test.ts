import i18n from '@/i18n/locale';
import { testStorage } from '@/utils/test-storage';
import { router } from '@/router';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { CHARACTERS_KEY } from '@/utils/storage-util';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

async function mountEditor() {
    testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const app = createApp({ render: () => h(RouterView) });
    app.use(i18n);
    app.use(pinia);
    app.use(router);
    app.mount(root);
    const store = useCharacterStore();
    store.select('sample-ilsa');
    await router.push('/create/step/heritage');
    await vi.waitFor(() => expect(root.querySelector('[data-action="settings"]')).not.toBeNull(), { timeout: 10000 });
    const unmount = () => {
        app.unmount();
        root.remove();
    };
    return { root, store, unmount };
}

const modal = (name: string) => document.body.querySelector<HTMLElement>(`[data-modal="${name}"]`);
const click = async (selector: string) => {
    document.body.querySelector<HTMLButtonElement>(selector)?.click();
    await nextTick();
    await nextTick();
};

describe('CharacterSettings', () => {
    beforeEach(() => localStorage.clear());

    it('deletes the character from Settings after confirming, then goes Home', async () => {
        const { store, unmount } = await mountEditor();
        expect(modal('settings')).toBeNull();

        await click('[data-action="settings"]');
        expect(modal('settings')?.getAttribute('role')).toBe('dialog');
        await click('[data-action="delete-character"]');
        expect(modal('confirm')?.textContent).toContain('Delete Ilsa for good?');
        expect(store.characters).toHaveLength(1);

        await click('[data-action="confirm-delete"]');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'));
        await vi.waitFor(() => expect(store.characters).toHaveLength(0));
        expect(modal('settings')).toBeNull();
        expect(modal('confirm')).toBeNull();
        unmount();
    }, 15000);

    it('keeps the character when the confirmation is canceled', async () => {
        const { store, unmount } = await mountEditor();
        await click('[data-action="settings"]');
        await click('[data-action="delete-character"]');
        await click('[data-action="cancel-delete"]');
        expect(modal('confirm')).toBeNull();
        expect(modal('settings')).not.toBeNull(); // back in Settings
        expect(document.activeElement?.getAttribute('data-action')).toBe('delete-character');

        modal('settings')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await nextTick();
        expect(modal('settings')).toBeNull();
        expect(store.characters).toHaveLength(1);
        expect(router.currentRoute.value.path).toBe('/create/step/heritage');
        unmount();
    }, 15000);
});
