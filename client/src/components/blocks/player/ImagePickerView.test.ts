import type { ImagePickerBlock } from '@/blocks/image-picker';
import { useCharacterStore } from '@/store/character-store';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import ImagePickerView from './ImagePickerView.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

let root: HTMLElement;

function mount(block: ImagePickerBlock) {
    ({ root } = mountComponent(() => h(ImagePickerView, { block }), { pinia: true }));
}

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.body.querySelector<T>(selector);
async function click(selector: string) {
    find(selector)?.click();
    await nextTick();
}

const BLOCK: ImagePickerBlock = {
    type: 'image-picker',
    images: ['high-fantasy.dwarf-cleric', 'high-fantasy.tabaxi-ranger'],
    bind: 'identity.portrait'
};

describe('ImagePickerView', () => {
    beforeEach(() => localStorage.clear());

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
        expect(categories.map((section) => section.getAttribute('data-image-category'))).toEqual(['high-fantasy']);
        expect(categories.every((section) => section.getAttribute('data-collapsible') === 'closed')).toBe(true);
        expect(categories[0].textContent?.trim()).toBe('High Fantasy');
        const tiles = [...document.body.querySelectorAll<HTMLButtonElement>('[data-pick-image] [data-image]')];
        expect(tiles.map((tile) => tile.getAttribute('aria-label'))).toEqual(['dwarf-cleric.jpg', 'tabaxi-ranger.jpg']);
        expect(tiles.every((tile) => tile.textContent?.trim() === '')).toBe(true);
    });

    it('highlights on click, applies only on Use, and keeps the value on Cancel', async () => {
        mount(BLOCK);
        await click('[data-action="choose-image"]');
        const use = () => find<HTMLButtonElement>('[data-pick-image] [data-action="use"]');
        expect(use()?.disabled).toBe(true);

        await click('[data-image="high-fantasy.tabaxi-ranger"]');
        expect(find('[data-image="high-fantasy.tabaxi-ranger"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(useCharacterStore().character.fields['identity.portrait']).toBeUndefined();
        expect(find('[data-pick-image]')).not.toBeNull();
        expect(use()?.disabled).toBe(false);

        await click('[data-pick-image] [data-action="use"]');
        expect(useCharacterStore().character.fields['identity.portrait']).toBe('high-fantasy.tabaxi-ranger');
        expect(find('[data-pick-image]')).toBeNull();
        expect(root.querySelector('[data-image-current] img')?.getAttribute('src')).toMatch(
            /portraits\/high-fantasy\/tabaxi-ranger\.jpg$/
        );

        // It reopens with the current image highlighted; Cancel drops a new highlight.
        await click('[data-action="choose-image"]');
        expect(find('[data-image="high-fantasy.tabaxi-ranger"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(use()?.disabled).toBe(false);
        await click('[data-image="high-fantasy.dwarf-cleric"]');
        expect(find('[data-image="high-fantasy.tabaxi-ranger"]')?.getAttribute('aria-pressed')).toBe('false');
        await click('[data-pick-image] [data-action="cancel"]');
        expect(find('[data-pick-image]')).toBeNull();
        expect(useCharacterStore().character.fields['identity.portrait']).toBe('high-fantasy.tabaxi-ranger');

        await click('[data-action="choose-image"]');
        expect(find('[data-image="high-fantasy.tabaxi-ranger"]')?.getAttribute('aria-pressed')).toBe('true');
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
