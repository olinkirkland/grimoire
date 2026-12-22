import i18n from '@/i18n/locale';
import { testStorage } from '@/utils/test-storage';
import { WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref, type App } from 'vue';
import SettingsModal from './SettingsModal.vue';

let app: App | null = null;
let root: HTMLElement;
const open = ref(true);
let closes = 0;

function mount() {
    closes = 0;
    open.value = true;
    root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    app = createApp({ render: () => h(SettingsModal, { open: open.value, onClose: () => closes++ }) });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
}

/** The modal is teleported to the body. */
const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.body.querySelector<T>(selector);

describe('SettingsModal', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('shows only the saved data: no theme picker', async () => {
        mount();
        await nextTick();
        expect(find('[data-app-settings] [data-theme-card]')).toBeNull();
        expect(find('[data-app-settings] input[type="checkbox"]')).toBeNull();
        expect(find('[data-storage-usage]')).not.toBeNull();
    });

    it('lists the saved characters and worlds with their sizes', async () => {
        const worlds = JSON.stringify([{ ...testWorld, id: 'mine' }]);
        testStorage.setItem(WORLDS_KEY, worlds);
        mount();
        await nextTick();
        expect(find('[data-usage="characters"]')?.textContent).toContain('No characters');
        const row = find('[data-usage="worlds"]')?.textContent ?? '';
        expect(row).toContain('1 system of your own');
        expect(row).toContain('KB');
        expect(find('[data-usage="total"]')?.textContent).toContain('Total');
    });

    it('closes from Done', async () => {
        mount();
        await nextTick();
        find('[data-action="close-settings"]')?.click();
        await nextTick();
        expect(closes).toBe(1);
    });
});
