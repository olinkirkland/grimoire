import type { ImagePickerBlock } from '@/blocks/image-picker';
import i18n from '@/i18n/locale';
import { useCharacterStore } from '@/store/character-store';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import ImagePickerView from './ImagePickerView.vue';

let app: App | null = null;
let root: HTMLElement;

function mount(block: ImagePickerBlock) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    app = createApp({ render: () => h(ImagePickerView, { block }) });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
}

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.body.querySelector<T>(selector);
const BLOCK: ImagePickerBlock = {
    type: 'image-picker',
    portraits: ['high-fantasy.dwarf-cleric', 'woodland.badger-lord'],
    bind: 'identity.portrait'
};

describe('ImagePickerView', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('shows Anonymous until a portrait is picked, and no URL field unless allowed', () => {
        mount(BLOCK);
        expect(root.querySelector('[data-image-current] img')?.getAttribute('src')).toMatch(/anonymous\.jpg$/);
        expect(root.querySelector('[data-image-caption]')?.textContent).toBe('Anonymous');
        expect(root.querySelector('[data-image-url]')).toBeNull();
    });

    it('picks a portrait through the modal, which lists only the offered ones by category, and closes', async () => {
        mount(BLOCK);
        find('[data-action="choose-portrait"]')?.click();
        await nextTick();
        const categories = [...document.body.querySelectorAll('[data-pick-portrait] [data-portrait-category]')];
        expect(categories.map((section) => section.getAttribute('data-portrait-category'))).toEqual([
            'high-fantasy',
            'woodland'
        ]);
        expect(categories[0].textContent).toContain('High Fantasy');
        const tiles = [...document.body.querySelectorAll<HTMLButtonElement>('[data-pick-portrait] [data-portrait]')];
        expect(tiles.map((tile) => tile.getAttribute('aria-label'))).toEqual(['Dwarf Cleric', 'Badger Lord']);
        expect(tiles.every((tile) => tile.getAttribute('aria-pressed') === 'false')).toBe(true);

        tiles[1].click();
        await nextTick();
        expect(useCharacterStore().character.fields['identity.portrait']).toBe('woodland.badger-lord');
        expect(find('[data-pick-portrait]')).toBeNull();
        expect(root.querySelector('[data-image-caption]')?.textContent).toBe('Badger Lord');
        expect(root.querySelector('[data-image-current] img')?.getAttribute('src')).toMatch(
            /portraits\/woodland\/badger-lord\.jpg$/
        );

        find('[data-action="choose-portrait"]')?.click();
        await nextTick();
        expect(find('[data-portrait="woodland.badger-lord"]')?.getAttribute('aria-pressed')).toBe('true');
    });

    it('keeps the URL field on the step when allowed', async () => {
        mount({ ...BLOCK, allowUrl: true });
        const input = root.querySelector<HTMLInputElement>('[data-image-url] input');
        expect(input).not.toBeNull();
        if (!input) return;
        input.value = 'https://example.com/me.png';
        input.dispatchEvent(new Event('input'));
        await nextTick();
        expect(useCharacterStore().character.fields['identity.portrait']).toBe('https://example.com/me.png');
        expect(root.querySelector('[data-image-caption]')?.textContent).toBe('Your image');
    });
});
