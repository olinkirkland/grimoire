import i18n from '@/i18n/locale';
import { useSettingsStore } from '@/store/settings-store';
import { SETTINGS_KEY, WORLDS_KEY } from '@/utils/storage-util';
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
    return useSettingsStore();
}

/** The modal is teleported to the body. */
const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.body.querySelector<T>(selector);

describe('SettingsModal', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('shows the four Theme Cards with the saved theme selected', async () => {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: 'high-fantasy', alwaysUseTheme: false }));
        mount();
        await nextTick();
        const cards = Array.from(document.body.querySelectorAll<HTMLElement>('[data-app-settings] [data-theme-card]'));
        expect(cards.map((card) => card.dataset.themeCard)).toEqual([
            'grimwild-light',
            'grimwild-dark',
            'high-fantasy',
            'woodland'
        ]);
        expect(cards.map((card) => card.querySelector('.theme-card__name')?.textContent)).toEqual([
            'Grimwild Light',
            'Grimwild Dark',
            'High Fantasy',
            'Woodland'
        ]);
        expect(find('[data-theme-card="high-fantasy"]')?.getAttribute('aria-pressed')).toBe('true');
    });

    it('picks a theme and the "always use" box, and saves them', async () => {
        const settings = mount();
        await nextTick();
        find('[data-theme-card="woodland"]')?.click();
        await nextTick();
        expect(settings.theme).toBe('woodland');
        expect(find('[data-theme-card="woodland"]')?.getAttribute('aria-pressed')).toBe('true');
        const box = find<HTMLInputElement>('[data-field="always-use-theme"]');
        expect(box?.closest('label')?.textContent).toContain('Always use this theme, whatever the world picks');
        if (!box) throw new Error('no checkbox');
        box.checked = true;
        box.dispatchEvent(new Event('change'));
        await nextTick();
        expect(settings.alwaysUseTheme).toBe(true);
        expect(settings.activeTheme).toBe('woodland');
        expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}')).toEqual({
            theme: 'woodland',
            alwaysUseTheme: true
        });
    });

    it('lists the saved characters and worlds with their sizes', async () => {
        const worlds = JSON.stringify([{ ...testWorld, id: 'mine' }]);
        localStorage.setItem(WORLDS_KEY, worlds);
        mount();
        await nextTick();
        expect(find('[data-usage="characters"]')?.textContent).toContain('No characters');
        const row = find('[data-usage="worlds"]')?.textContent ?? '';
        expect(row).toContain('1 world of your own');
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
