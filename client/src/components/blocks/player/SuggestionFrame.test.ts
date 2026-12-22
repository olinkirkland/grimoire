import type { TextFieldBlock } from '@/blocks/text-field';
import type { TextListBlock } from '@/blocks/text-list';
import i18n from '@/i18n/locale';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App, type Component } from 'vue';
import TextFieldView from './TextFieldView.vue';
import TextListView from './TextListView.vue';

let app: App | null = null;
let root: HTMLElement;

/** The default world's block binding `bind`, or a changed copy of it. */
function worldBlock<T>(bind: string): T {
    const world = useWorldStore().worldById(DEFAULT_WORLD_ID);
    const block = world?.steps
        .flatMap((step) => step.blocks)
        .find((candidate) => 'bind' in candidate && candidate.bind === bind);
    if (!block) throw new Error('fixture changed');
    return structuredClone(block) as T;
}

function setup() {
    const pinia = createPinia();
    setActivePinia(pinia);
    useCharacterStore().startNew(DEFAULT_WORLD_ID);
    return pinia;
}

function mount(view: Component, block: unknown, pinia: ReturnType<typeof createPinia>) {
    root = document.createElement('div');
    document.body.appendChild(root);
    app = createApp({ render: () => h(view, { block }) });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
}

const field = (bind: string) => useCharacterStore().character.fields[bind];

async function click(element: Element | null | undefined) {
    (element as HTMLElement | null)?.click();
    await nextTick();
}

describe('SuggestionFrame', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('shows the badge, the prompt and both buttons on the heritage field', () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        mount(TextFieldView, block, pinia);
        const frame = root.querySelector('[data-suggestion]');
        expect(frame?.textContent).toContain('Suggestion');
        expect(frame?.querySelector('[data-suggestion-text]')?.textContent?.trim()).toBe(block.suggestion?.text);
        expect(frame?.querySelector('[data-action="randomize"]')).not.toBeNull();
        expect(frame?.querySelector('[data-action="suggestion-modal"]')).not.toBeNull();
    });

    it('randomize replaces an Input Text value with a filled template', async () => {
        const pinia = setup();
        mount(TextFieldView, worldBlock<TextFieldBlock>('heritage.name'), pinia);
        useCharacterStore().setField('heritage.name', 'Old');
        await click(root.querySelector('[data-action="randomize"]'));
        const value = field('heritage.name');
        expect(typeof value).toBe('string');
        expect(value).not.toBe('Old');
        expect(value).toMatch(/ of the /);
        expect(value).not.toMatch(/[{}]/);
    });

    it('hides the modal button with one list and no templates', () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        block.suggestion = { enabled: true, lists: ['traits'] };
        mount(TextFieldView, block, pinia);
        expect(root.querySelector('[data-action="randomize"]')).not.toBeNull();
        expect(root.querySelector('[data-action="suggestion-modal"]')).toBeNull();
    });

    it('shows nothing when the suggestion is off', () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        block.suggestion = { enabled: false, lists: ['traits'] };
        mount(TextFieldView, block, pinia);
        expect(root.querySelector('[data-suggestion]')).toBeNull();
    });

    it('randomize fills the first empty entry of an Input Text List, else the last one when full', async () => {
        const pinia = setup();
        const block = worldBlock<TextListBlock>('personality.features');
        mount(TextListView, block, pinia);
        useCharacterStore().setField('personality.features', ['Warm smile']);
        await nextTick();
        await click(root.querySelector('[data-action="randomize"]'));
        const filled = field('personality.features') as string[];
        expect(filled).toHaveLength(2);
        expect(filled[0]).toBe('Warm smile');
        useCharacterStore().setField('personality.features', ['a', 'b', 'c']);
        await nextTick();
        await click(root.querySelector('[data-action="randomize"]'));
        const full = field('personality.features') as string[];
        expect(full.slice(0, 2)).toEqual(['a', 'b']);
        expect(full).toHaveLength(3);
        expect(full[2]).not.toBe('c');
    });

    it('the modal rolls one row per template list, locks rows and uses the preview', async () => {
        const pinia = setup();
        mount(TextFieldView, worldBlock<TextFieldBlock>('heritage.name'), pinia);
        await click(root.querySelector('[data-action="suggestion-modal"]'));
        await nextTick();
        const modal = document.body.querySelector('[data-suggestion-modal]');
        expect(modal?.querySelector('select')).not.toBeNull();
        const rows = [...(modal?.querySelectorAll('[data-row]') ?? [])];
        expect(rows.map((row) => row.getAttribute('data-row'))).toEqual([
            'heritage-folk',
            'heritage-mood',
            'heritage-land'
        ]);

        const word = () => rows[0].querySelector('[data-word]')?.textContent;
        const before = word();
        await click(rows[0].querySelector('[data-action="lock"]'));
        expect(rows[0].querySelector<HTMLButtonElement>('[data-action="reroll"]')?.disabled).toBe(true);
        expect(word()).toBe(before);

        const preview = modal?.querySelector('[data-preview]')?.textContent ?? '';
        expect(preview).toContain(before ?? '?');
        await click(modal?.querySelector('[data-action="use-suggestion"]'));
        expect(field('heritage.name')).toBe(preview);
    });
});
