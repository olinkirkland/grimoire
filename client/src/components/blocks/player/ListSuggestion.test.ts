import type { TextFieldBlock } from '@/blocks/text-field';
import type { TextListBlock } from '@/blocks/text-list';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, type Component } from 'vue';
import TextFieldView from './TextFieldView.vue';
import TextListView from './TextListView.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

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
    ({ root } = mountComponent(() => h(view, { block }), { pinia }));
}

const field = (bind: string) => useCharacterStore().character.fields[bind];

async function click(element: Element | null | undefined) {
    (element as HTMLElement | null)?.click();
    await nextTick();
}

describe('List Suggestion', () => {
    beforeEach(() => localStorage.clear());

    it('shows Randomize and More options as links below the input, and no panel', () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        mount(TextFieldView, block, pinia);
        expect(root.querySelector('[data-field-box] button')).toBeNull();
        const links = [...root.querySelectorAll('.field + [data-suggestion-links] button')];
        expect(links.map((link) => link.textContent?.trim())).toEqual(['Randomize', 'More options']);
        expect(links.map((link) => link.getAttribute('aria-label'))).toEqual(['Randomize', 'More options']);
        expect(root.querySelector('[data-suggestion]')).toBeNull();
        expect(root.textContent).not.toContain(block.suggestion?.text);
    });

    it("shows the designer's prompt at the top of the dialog", async () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        mount(TextFieldView, block, pinia);
        await click(root.querySelector('[data-action="suggestion-modal"]'));
        await nextTick();
        const prompt = () => document.body.querySelector('[data-suggestion-modal] [data-suggestion-prompt]');
        expect(prompt()?.textContent).toBe(block.suggestion?.text);
        expect(prompt()?.previousElementSibling).toBeNull();
    });

    it('shows no prompt in the dialog when the designer wrote none', async () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        delete block.suggestion?.text;
        mount(TextFieldView, block, pinia);
        await click(root.querySelector('[data-action="suggestion-modal"]'));
        await nextTick();
        expect(document.body.querySelector('[data-suggestion-modal]')).not.toBeNull();
        expect(document.body.querySelector('[data-suggestion-prompt]')).toBeNull();
    });

    it('randomize replaces a Text Input value with a filled template', async () => {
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

    it('hides More options with one list and no templates', () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        block.suggestion = { type: 'list', lists: ['story.traits'] };
        mount(TextFieldView, block, pinia);
        expect(root.querySelector('[data-action="randomize"]')).not.toBeNull();
        expect(root.querySelector('[data-action="suggestion-modal"]')).toBeNull();
    });

    it('disables the links when the lists are empty', () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        block.suggestion = { type: 'list', lists: ['no.such', 'no.list'] };
        mount(TextFieldView, block, pinia);
        const links = [...root.querySelectorAll<HTMLButtonElement>('[data-suggestion-links] button')];
        expect(links.map((link) => link.disabled)).toEqual([true, true]);
    });

    it('shows nothing without a suggestion', () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        delete block.suggestion;
        mount(TextFieldView, block, pinia);
        expect(root.querySelector('[data-suggestion]')).toBeNull();
        expect(root.querySelector('[data-suggestion-links]')).toBeNull();
    });

    it('puts the links below each input of a Text Input List, and shows no panel', () => {
        const pinia = setup();
        const block = worldBlock<TextListBlock>('personality.features');
        mount(TextListView, block, pinia);
        expect(root.querySelector('[data-suggestion]')).toBeNull();
        expect(root.textContent).not.toContain(block.suggestion?.text);
        const entries = [...root.querySelectorAll('li')];
        expect(entries).toHaveLength(3);
        for (const [index, entry] of entries.entries()) {
            const randomize = entry.querySelector('.field + div [data-action="randomize"]');
            expect(randomize?.getAttribute('aria-label')).toBe(`Randomize entry #${index + 1}`);
            expect(entry.querySelector('[data-action="suggestion-modal"]')?.getAttribute('aria-label')).toBe(
                `More options for entry #${index + 1}`
            );
        }
    });

    it('shows each entry prompt as its placeholder in "Different per entry" mode', () => {
        const pinia = setup();
        const block = worldBlock<TextListBlock>('personality.features');
        mount(TextListView, block, pinia);
        const placeholders = [...root.querySelectorAll('li input')].map((input) => input.getAttribute('placeholder'));
        expect(placeholders).toEqual(block.suggestion?.entries?.map((entry) => entry.text));
    });

    it("an entry's Randomize fills that entry from its own suggestion", async () => {
        const pinia = setup();
        mount(TextListView, worldBlock<TextListBlock>('personality.features'), pinia);
        useCharacterStore().setField('personality.features', ['a', 'b', 'c']);
        await nextTick();
        await click(root.querySelectorAll('li')[1].querySelector('[data-action="randomize"]'));
        const filled = field('personality.features') as string[];
        expect(filled[0]).toBe('a');
        expect(filled[2]).toBe('c');
        expect(filled[1]).toMatch(/ eyes, /);
    });

    it('"Same for every entry" fills the clicked entry from the shared suggestion', async () => {
        const pinia = setup();
        const block = worldBlock<TextListBlock>('personality.features');
        block.suggestion = { enabled: true, lists: ['story.traits'] };
        mount(TextListView, block, pinia);
        await click(root.querySelectorAll('li')[2].querySelector('[data-action="randomize"]'));
        const filled = field('personality.features') as string[];
        expect(filled.slice(0, 2)).toEqual(['', '']);
        expect(filled[2]).toBeTruthy();
    });

    it("the modal's Use fills the entry it was opened from", async () => {
        const pinia = setup();
        const block = worldBlock<TextListBlock>('personality.features');
        mount(TextListView, block, pinia);
        await click(root.querySelectorAll('li')[0].querySelector('[data-action="suggestion-modal"]'));
        await nextTick();
        const modal = document.body.querySelector('[data-suggestion-modal]');
        expect(modal?.querySelector('[data-suggestion-prompt]')?.textContent).toBe(block.suggestion?.text);
        const preview = modal?.querySelector('[data-preview]')?.textContent ?? '';
        expect(preview).toMatch(/ and /);
        await click(modal?.querySelector('[data-action="use-suggestion"]'));
        expect(field('personality.features')).toEqual([preview]);
    });

    it('the modal shows one box per template list, locks words and uses the result', async () => {
        const pinia = setup();
        mount(TextFieldView, worldBlock<TextFieldBlock>('heritage.name'), pinia);
        await click(root.querySelector('[data-action="suggestion-modal"]'));
        await nextTick();
        const modal = document.body.querySelector('[data-suggestion-modal]');
        expect(modal?.querySelector('[data-field="suggestion-template"]')).not.toBeNull();
        expect(modal?.querySelector('details')).toBeNull();
        expect(modal?.textContent).not.toContain('Words in');
        expect(modal?.textContent).not.toContain('Result');
        expect(modal?.querySelectorAll('[data-flow-arrow]')).toHaveLength(4);
        expect(modal?.querySelector('[data-suggestion-hint]')).not.toBeNull();
        expect(modal?.querySelector('[data-action="roll-all"] [data-preview]')).not.toBeNull();
        const rows = [...(modal?.querySelectorAll('[data-row]') ?? [])];
        expect(rows.map((row) => row.getAttribute('data-row'))).toEqual([
            'heritage.folk',
            'heritage.mood',
            'heritage.land'
        ]);

        const word = () => rows[0].querySelector('[data-word]')?.textContent;
        const before = word();
        await click(rows[0].querySelector('[data-action="lock"]'));
        expect(rows[0].querySelector<HTMLButtonElement>('[data-action="reroll"]')?.disabled).toBe(true);
        expect(rows[0].querySelector('[data-action="reroll"]')?.textContent).toBe(before);
        expect(rows[0].querySelector('[data-word-list]')?.textContent).toBe('Folk');
        expect(rows[0].querySelector('.suggestion-word__card [data-word-list]')).toBeNull();
        await click(modal?.querySelector('[data-action="roll-all"]'));
        expect(word()).toBe(before);

        const preview = modal?.querySelector('[data-preview]')?.textContent ?? '';
        expect(preview).toContain(before ?? '?');
        await click(modal?.querySelector('[data-action="use-suggestion"]'));
        expect(field('heritage.name')).toBe(preview);
    });

    it('leaves out the template and its arrow with fewer than two templates', async () => {
        const pinia = setup();
        const block = worldBlock<TextFieldBlock>('heritage.name');
        block.suggestion = { type: 'list', lists: ['heritage.folk', 'heritage.land'] };
        mount(TextFieldView, block, pinia);
        await click(root.querySelector('[data-action="suggestion-modal"]'));
        await nextTick();
        const modal = document.body.querySelector('[data-suggestion-modal]');
        expect(modal?.querySelector('[data-field="suggestion-template"]')).toBeNull();
        expect(modal?.querySelectorAll('[data-row] [data-flow-arrow]')).toHaveLength(2);
        expect(modal?.querySelectorAll('[data-flow-arrow]')).toHaveLength(2);
    });

    it('a click on a word rerolls only that word, and a click on the result rolls every unlocked one', async () => {
        const pinia = setup();
        mount(TextFieldView, worldBlock<TextFieldBlock>('heritage.name'), pinia);
        await click(root.querySelector('[data-action="suggestion-modal"]'));
        await nextTick();
        const modal = document.body.querySelector('[data-suggestion-modal]');
        const words = () => [...(modal?.querySelectorAll('[data-word]') ?? [])].map((word) => word.textContent);
        const random = vi.spyOn(Math, 'random').mockReturnValue(0);
        const rollAll = modal?.querySelector<HTMLButtonElement>('[data-action="roll-all"]');
        await click(rollAll);
        const first = words();

        random.mockReturnValue(0.999);
        await click(modal?.querySelector('[data-row="heritage.mood"] [data-action="reroll"]'));
        const second = words();
        expect(second[0]).toBe(first[0]);
        expect(second[1]).not.toBe(first[1]);
        expect(second[2]).toBe(first[2]);

        await click(modal?.querySelector('[data-row="heritage.folk"] [data-action="lock"]'));
        await click(rollAll);
        expect(words()[0]).toBe(first[0]);
        expect(words()[2]).not.toBe(first[2]);

        for (const id of ['heritage.mood', 'heritage.land'])
            await click(modal?.querySelector(`[data-row="${id}"] [data-action="lock"]`));
        expect(rollAll?.disabled).toBe(true);
        random.mockRestore();
    });
});
