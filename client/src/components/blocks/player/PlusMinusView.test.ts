import type { PlusMinusBlock } from '@/blocks/plus-minus';
import { flatBlocks } from '@/blocks/registry';
import i18n from '@/i18n/locale';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import PlusMinusView from './PlusMinusView.vue';

let app: App | null = null;
let root: HTMLElement;

function mount(edit: (block: PlusMinusBlock) => PlusMinusBlock = (block) => block) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const world = useWorldStore().worldById(DEFAULT_WORLD_ID);
    const found = (world?.steps ?? [])
        .flatMap((step) => flatBlocks(step.blocks ?? []))
        .find((candidate): candidate is PlusMinusBlock => candidate.type === 'plus-minus');
    if (!found) throw new Error('fixture changed');
    const block = edit(found);
    app = createApp({ render: () => h(PlusMinusView, { block }) });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
    return block;
}

function items() {
    return [...root.querySelectorAll<HTMLButtonElement>('.pick-reject__item')];
}

function marks() {
    return items().map((item) => item.dataset.state);
}

describe('PlusMinusView (Pick and Reject)', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('shows the prompt with the example after it in muted italics', () => {
        mount();
        const prompt = root.querySelector('.plus-minus-view__prompt');
        expect(prompt?.textContent).toContain('Choose 2');
        expect(prompt?.querySelector('strong')?.textContent).toBe('traits');
        expect(prompt?.querySelector('.plus-minus-view__example')?.textContent).toContain('e.g., Brave and rash');
        expect(prompt?.textContent).toMatch(/doesn't\. e\.g\., Brave/);
    });

    it('leaves the prompt out when the block has none', () => {
        mount((block) => ({ ...block, prompt: undefined, example: undefined }));
        expect(root.querySelector('.plus-minus-view__prompt')).toBeNull();
    });

    it('lays the options in an inset grid of empty circles', () => {
        mount();
        expect(root.querySelector('.card--inset .pick-reject__items')).not.toBeNull();
        expect(items().length).toBeGreaterThan(3);
        expect(marks().every((state) => state === 'none')).toBe(true);
        expect(root.querySelectorAll('.far.fa-circle').length).toBe(items().length);
    });

    it('cycles an option: empty, picked, rejected, empty', async () => {
        const block = mount();
        const first = () => items()[0];
        first()?.click();
        await nextTick();
        expect(first()?.dataset.state).toBe('plus');
        expect(first()?.querySelector('.fas.fa-circle')).not.toBeNull();
        first()?.click();
        await nextTick();
        expect(first()?.dataset.state).toBe('minus');
        expect(first()?.querySelector('.fa-ban')).not.toBeNull();
        expect(useCharacterStore().character.fields[block.bind]).toEqual({ plus: [], minus: [expect.any(String)] });
        first()?.click();
        await nextTick();
        expect(first()?.dataset.state).toBe('none');
        expect(useCharacterStore().character.fields[block.bind]).toBeUndefined();
    });

    it('skips a full side: once the picks are full, a click rejects', async () => {
        const block = mount();
        for (let i = 0; i < block.plus; i++) {
            items()[i]?.click();
            await nextTick();
        }
        items()[block.plus]?.click();
        await nextTick();
        expect(marks().slice(0, block.plus + 1)).toEqual([...Array(block.plus).fill('plus'), 'minus']);
        // Both sides full: a further click leaves the option empty.
        items()[block.plus + 1]?.click();
        await nextTick();
        expect(items()[block.plus + 1]?.dataset.state).toBe('none');
    });
});
