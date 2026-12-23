import { useDesignerStore } from '@/store/designer-store';
import { IMAGE_IDS } from '@/utils/ui/images';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import ImagePickerForm from './ImagePickerForm.vue';
import { freshPinia, mountComponent } from '@/test/mount-component-test-helper';

let root: HTMLElement;

function mount(block: Record<string, unknown>) {
    const pinia = freshPinia();
    useDesignerStore().open('mine');
    const current = ref<unknown>(block);
    ({ root } = mountComponent(
        () => h(ImagePickerForm, { block: current.value, onUpdate: (next: unknown) => (current.value = next) }),
        { pinia }
    ));
    return current;
}

/** The modal is teleported to the body. */
const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.body.querySelector<T>(selector);
/** A category's tri-state checkbox; its state is on the checkbox's wrapper. */
const category = (id: string) => find<HTMLInputElement>(`[data-field="category-${id}"]`);
const state = (id: string) => find(`[data-image-category="${id}"] [data-category-state]`)?.dataset.categoryState;

async function click(selector: string) {
    find(selector)?.click();
    await nextTick();
}

describe('ImagePickerForm', () => {
    beforeEach(() => localStorage.clear());

    it('counts the available images and opens the chooser', async () => {
        const images = ['high-fantasy.tiefling-bard', 'high-fantasy.dwarf-cleric', 'high-fantasy.tabaxi-ranger'];
        mount({ type: 'image-picker', images, bind: 'p' });
        expect(root.querySelector('[data-images-count]')?.textContent?.trim()).toBe(
            `3 of ${IMAGE_IDS.length} images available`
        );
        expect(find('[data-choose-images]')).toBeNull();
        await click('[data-action="choose-images"]');
        expect(find('[data-choose-images]')).not.toBeNull();
        expect(find('[data-choose-images] .modal__title')?.textContent).toContain('Available Images');
        expect(state('high-fantasy')).toBe('some');
        expect(category('high-fantasy')?.indeterminate).toBe(true);
        expect(find('[data-image-category="high-fantasy"] [data-collapsible-toggle]')?.getAttribute('aria-label')).toBe(
            'Hide High Fantasy'
        );
    });

    it('ticks and unticks whole categories and single images, applying each change at once', async () => {
        const block = mount({ type: 'image-picker', bind: 'p' });
        await click('[data-action="choose-images"]');
        expect(state('high-fantasy')).toBe('all');
        expect(category('high-fantasy')?.checked).toBe(true);

        // Unticking everything offers all again (the key goes), though the chooser keeps showing nothing ticked.
        category('high-fantasy')?.click();
        await nextTick();
        expect((block.value as { images?: string[] }).images).toBeUndefined();
        expect(state('high-fantasy')).toBe('none');

        find<HTMLInputElement>('[data-image="high-fantasy.tabaxi-ranger"] input')?.click();
        await nextTick();
        expect(state('high-fantasy')).toBe('some');
        expect((block.value as { images: string[] }).images).toEqual(['high-fantasy.tabaxi-ranger']);

        category('high-fantasy')?.click();
        await nextTick();
        expect(state('high-fantasy')).toBe('all');
        expect((block.value as { images?: string[] }).images).toBeUndefined();

        find<HTMLInputElement>('[data-image="high-fantasy.tabaxi-ranger"] input')?.click();
        await nextTick();
        expect(state('high-fantasy')).toBe('some');
        expect((block.value as { images: string[] }).images).not.toContain('high-fantasy.tabaxi-ranger');

        await click('[data-choose-images] [data-action="done"]');
        expect(find('[data-choose-images]')).toBeNull();
        expect(root.querySelector('[data-images-count]')?.textContent).toContain(`${IMAGE_IDS.length - 1} of`);
    });

    it('collapses a category', async () => {
        mount({ type: 'image-picker', bind: 'p' });
        await click('[data-action="choose-images"]');
        const toggle = find('[data-image-category="high-fantasy"] [data-collapsible-toggle]');
        expect(toggle?.getAttribute('aria-expanded')).toBe('true');
        toggle?.click();
        await nextTick();
        expect(toggle?.getAttribute('aria-expanded')).toBe('false');
        const body = find(`#${toggle?.getAttribute('aria-controls')}`);
        expect(body?.style.display).toBe('none');
    });

    it('shows each image as a wide tile with its file name, toggled by a click anywhere on it', async () => {
        const block = mount({ type: 'image-picker', bind: 'p' });
        await click('[data-action="choose-images"]');
        const tile = find('[data-image="high-fantasy.tabaxi-ranger"]');
        expect(tile?.querySelector('.image-check-tile__label')?.textContent?.trim()).toBe('tabaxi-ranger.jpg');
        expect(document.body.textContent).not.toContain('Tabaxi Ranger');
        expect(tile?.querySelector('input')?.closest('label')?.textContent?.trim()).toBe('tabaxi-ranger.jpg');
        expect(find('[data-image-category="high-fantasy"] ul')?.classList.contains('grid-cols-2')).toBe(true);

        tile?.querySelector<HTMLElement>('[data-image-frame]')?.click();
        await nextTick();
        expect(tile?.querySelector('input')?.checked).toBe(false);
        expect((block.value as { images: string[] }).images).not.toContain('high-fantasy.tabaxi-ranger');

        tile?.click();
        await nextTick();
        expect(tile?.querySelector('input')?.checked).toBe(true);
        expect((block.value as { images?: string[] }).images).toBeUndefined();

        // The checkbox itself toggles once, not twice.
        tile?.querySelector('input')?.click();
        await nextTick();
        expect(tile?.querySelector('input')?.checked).toBe(false);
    });
});
