import i18n from '@/i18n/locale';
import { useDesignerStore } from '@/store/designer-store';
import { IMAGE_IDS } from '@/utils/images';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref, type App } from 'vue';
import ImagePickerForm from './ImagePickerForm.vue';

let app: App | null = null;
let root: HTMLElement;

function mount(block: Record<string, unknown>) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    useDesignerStore().open('mine');
    const current = ref<unknown>(block);
    app = createApp({
        render: () => h(ImagePickerForm, { block: current.value, onUpdate: (next: unknown) => (current.value = next) })
    });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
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
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('counts the available images and opens the chooser', async () => {
        const portraits = ['woodland.badger-lord', 'doskvol.skovlander-cutter', 'doskvol.tycherosi-whisper'];
        mount({ type: 'image-picker', portraits, bind: 'p' });
        expect(root.querySelector('[data-images-count]')?.textContent?.trim()).toBe(
            `3 of ${IMAGE_IDS.length} images available`
        );
        expect(find('[data-choose-images]')).toBeNull();
        await click('[data-action="choose-images"]');
        expect(find('[data-choose-images]')).not.toBeNull();
        expect(find('[data-choose-images] .modal__title')?.textContent).toContain('Available Images');
        expect(state('woodland')).toBe('some');
        expect(category('woodland')?.indeterminate).toBe(true);
        expect(state('doskvol')).toBe('all');
        expect(category('doskvol')?.checked).toBe(true);
        expect(state('high-fantasy')).toBe('none');
        expect(find('[data-image-category="high-fantasy"] [data-collapsible-toggle]')?.getAttribute('aria-label')).toBe(
            'Hide High Fantasy'
        );
    });

    it('ticks and unticks whole categories and single images, applying each change at once', async () => {
        const block = mount({ type: 'image-picker', bind: 'p' });
        await click('[data-action="choose-images"]');
        expect(state('woodland')).toBe('all');

        category('high-fantasy')?.click();
        await nextTick();
        expect((block.value as { portraits: string[] }).portraits).toEqual([
            'doskvol.tycherosi-whisper',
            'doskvol.skovlander-cutter',
            'woodland.badger-lord',
            'woodland.mouse-chronicler'
        ]);

        find<HTMLInputElement>('[data-image="woodland.badger-lord"] input')?.click();
        await nextTick();
        expect(state('woodland')).toBe('some');
        expect((block.value as { portraits: string[] }).portraits).not.toContain('woodland.badger-lord');

        category('woodland')?.click();
        await nextTick();
        expect(state('woodland')).toBe('all');

        // Unticking everything offers all again (the key goes), though the chooser keeps showing nothing ticked.
        category('woodland')?.click();
        await nextTick();
        category('doskvol')?.click();
        await nextTick();
        expect((block.value as { portraits?: string[] }).portraits).toBeUndefined();
        expect(state('doskvol')).toBe('none');

        await click('[data-choose-images] [data-action="done"]');
        expect(find('[data-choose-images]')).toBeNull();
        expect(root.querySelector('[data-images-count]')?.textContent).toContain(`${IMAGE_IDS.length} of`);
    });

    it('collapses a category', async () => {
        mount({ type: 'image-picker', bind: 'p' });
        await click('[data-action="choose-images"]');
        const toggle = find('[data-image-category="woodland"] [data-collapsible-toggle]');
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
        const tile = find('[data-image="woodland.badger-lord"]');
        expect(tile?.querySelector('.image-check-tile__label')?.textContent?.trim()).toBe('badger-lord.jpg');
        expect(document.body.textContent).not.toContain('Badger Lord');
        expect(tile?.querySelector('input')?.closest('label')?.textContent?.trim()).toBe('badger-lord.jpg');
        expect(find('[data-image-category="woodland"] ul')?.classList.contains('grid-cols-2')).toBe(true);

        tile?.querySelector<HTMLElement>('[data-image-frame]')?.click();
        await nextTick();
        expect(tile?.querySelector('input')?.checked).toBe(false);
        expect((block.value as { portraits: string[] }).portraits).not.toContain('woodland.badger-lord');

        tile?.click();
        await nextTick();
        expect(tile?.querySelector('input')?.checked).toBe(true);
        expect((block.value as { portraits?: string[] }).portraits).toBeUndefined();

        // The checkbox itself toggles once, not twice.
        tile?.querySelector('input')?.click();
        await nextTick();
        expect(tile?.querySelector('input')?.checked).toBe(false);
    });
});
