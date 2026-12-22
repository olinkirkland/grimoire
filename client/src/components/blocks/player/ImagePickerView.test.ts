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
async function click(selector: string) {
    find(selector)?.click();
    await nextTick();
}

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

    it('shows Anonymous with no caption until an image is picked, and no URL field unless allowed', () => {
        mount(BLOCK);
        expect(root.querySelector('[data-image-current] img')?.getAttribute('src')).toMatch(/anonymous\.jpg$/);
        expect(root.querySelector('[data-image-current] img')?.getAttribute('alt')).toBe('Anonymous');
        expect(root.querySelector('figcaption, [data-image-caption]')).toBeNull();
        expect(root.querySelector('[data-image-url]')).toBeNull();
    });

    it('lists only the offered images by collapsed category, with no captions', async () => {
        mount(BLOCK);
        await click('[data-action="choose-image"]');
        const categories = [...document.body.querySelectorAll('[data-pick-image] [data-image-category]')];
        expect(categories.map((section) => section.getAttribute('data-image-category'))).toEqual([
            'high-fantasy',
            'woodland'
        ]);
        expect(categories.every((section) => section.getAttribute('data-collapsible') === 'closed')).toBe(true);
        expect(categories[0].textContent?.trim()).toBe('High Fantasy');
        const tiles = [...document.body.querySelectorAll<HTMLButtonElement>('[data-pick-image] [data-image]')];
        expect(tiles.map((tile) => tile.getAttribute('aria-label'))).toEqual(['dwarf-cleric.jpg', 'badger-lord.jpg']);
        expect(tiles.every((tile) => tile.textContent?.trim() === '')).toBe(true);
    });

    it('highlights on click, applies only on Use, and keeps the value on Cancel', async () => {
        mount(BLOCK);
        await click('[data-action="choose-image"]');
        const use = () => find<HTMLButtonElement>('[data-pick-image] [data-action="use"]');
        expect(use()?.disabled).toBe(true);

        await click('[data-image="woodland.badger-lord"]');
        expect(find('[data-image="woodland.badger-lord"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(useCharacterStore().character.fields['identity.portrait']).toBeUndefined();
        expect(find('[data-pick-image]')).not.toBeNull();
        expect(use()?.disabled).toBe(false);

        await click('[data-pick-image] [data-action="use"]');
        expect(useCharacterStore().character.fields['identity.portrait']).toBe('woodland.badger-lord');
        expect(find('[data-pick-image]')).toBeNull();
        expect(root.querySelector('[data-image-current] img')?.getAttribute('src')).toMatch(
            /portraits\/woodland\/badger-lord\.jpg$/
        );

        // It reopens with the current image highlighted; Cancel drops a new highlight.
        await click('[data-action="choose-image"]');
        expect(find('[data-image="woodland.badger-lord"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(use()?.disabled).toBe(false);
        await click('[data-image="high-fantasy.dwarf-cleric"]');
        expect(find('[data-image="woodland.badger-lord"]')?.getAttribute('aria-pressed')).toBe('false');
        await click('[data-pick-image] [data-action="cancel"]');
        expect(find('[data-pick-image]')).toBeNull();
        expect(useCharacterStore().character.fields['identity.portrait']).toBe('woodland.badger-lord');

        await click('[data-action="choose-image"]');
        expect(find('[data-image="woodland.badger-lord"]')?.getAttribute('aria-pressed')).toBe('true');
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
        expect(root.querySelector('[data-image-current] img')?.getAttribute('alt')).toBe('Your image');
    });
});
