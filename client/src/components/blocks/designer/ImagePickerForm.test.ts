import i18n from '@/i18n/locale';
import { useDesignerStore } from '@/store/designer-store';
import { PORTRAIT_IDS } from '@/utils/portraits';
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
const state = (id: string) => find(`[data-portrait-category="${id}"] [data-category-state]`)?.dataset.categoryState;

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

    it('counts the offered portraits and opens the chooser', async () => {
        const portraits = ['woodland.badger-lord', 'doskvol.skovlander-cutter', 'doskvol.tycherosi-whisper'];
        mount({ type: 'image-picker', portraits, bind: 'p' });
        expect(root.querySelector('[data-portraits-count]')?.textContent?.trim()).toBe(
            `3 of ${PORTRAIT_IDS.length} portraits offered`
        );
        expect(find('[data-choose-portraits]')).toBeNull();
        await click('[data-action="choose-portraits"]');
        expect(find('[data-choose-portraits]')).not.toBeNull();
        expect(state('woodland')).toBe('some');
        expect(category('woodland')?.indeterminate).toBe(true);
        expect(state('doskvol')).toBe('all');
        expect(category('doskvol')?.checked).toBe(true);
        expect(state('high-fantasy')).toBe('none');
        expect(
            find('[data-portrait-category="high-fantasy"] [data-collapsible-toggle]')?.getAttribute('aria-label')
        ).toBe('Hide High Fantasy');
    });

    it('ticks and unticks whole categories and single portraits, applying each change at once', async () => {
        const block = mount({ type: 'image-picker', bind: 'p' });
        await click('[data-action="choose-portraits"]');
        expect(state('woodland')).toBe('all');

        category('high-fantasy')?.click();
        await nextTick();
        expect((block.value as { portraits: string[] }).portraits).toEqual([
            'doskvol.tycherosi-whisper',
            'doskvol.skovlander-cutter',
            'woodland.badger-lord',
            'woodland.mouse-chronicler'
        ]);

        find<HTMLInputElement>('[data-portrait="woodland.badger-lord"] input')?.click();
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

        await click('[data-choose-portraits] [data-action="done"]');
        expect(find('[data-choose-portraits]')).toBeNull();
        expect(root.querySelector('[data-portraits-count]')?.textContent).toContain(`${PORTRAIT_IDS.length} of`);
    });

    it('collapses a category', async () => {
        mount({ type: 'image-picker', bind: 'p' });
        await click('[data-action="choose-portraits"]');
        const toggle = find('[data-portrait-category="woodland"] [data-collapsible-toggle]');
        expect(toggle?.getAttribute('aria-expanded')).toBe('true');
        toggle?.click();
        await nextTick();
        expect(toggle?.getAttribute('aria-expanded')).toBe('false');
        const body = find(`#${toggle?.getAttribute('aria-controls')}`);
        expect(body?.style.display).toBe('none');
    });
});
