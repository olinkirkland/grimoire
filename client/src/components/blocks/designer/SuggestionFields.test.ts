import i18n from '@/i18n/locale';
import { useDesignerStore } from '@/store/designer-store';
import { WORLDS_KEY } from '@/utils/storage-util';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref, type Component } from 'vue';
import TextFieldForm from './TextFieldForm.vue';
import TextListForm from './TextListForm.vue';

const WORLD = {
    schemaVersion: 1,
    id: 'mine',
    name: 'Mine',
    lists: { folk: { label: 'Folk', items: ['elf'] }, land: { items: ['hills'] } },
    paths: [],
    talents: [],
    steps: [{ id: 'one', label: 'One', blocks: [{ type: 'text-field', label: 'Name', bind: 'name' }] }]
};

let unmount: () => void = () => {};

function mountForm(form: Component, block: unknown) {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    useDesignerStore().open('mine');
    const current = ref(block);
    const emitted: unknown[] = [];
    const app = createApp({
        render: () =>
            h(form, {
                block: current.value,
                onUpdate: (next: unknown) => {
                    emitted.push(next);
                    current.value = next;
                }
            })
    });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
    unmount = () => {
        app.unmount();
        root.remove();
    };
    return { root, last: () => emitted[emitted.length - 1] };
}

async function type(root: HTMLElement, selector: string, value: string) {
    const input = root.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await nextTick();
}

async function tick(root: HTMLElement, selector: string, checked: boolean) {
    const input = root.querySelector(selector) as HTMLInputElement;
    input.checked = checked;
    input.dispatchEvent(new Event('change'));
    await nextTick();
}

const BLOCK = { type: 'text-field', label: 'Name', bind: 'name' };
const LIST = { type: 'text-list', count: 2, bind: 'look' };

async function choose(root: HTMLElement, selector: string, value: string) {
    const select = root.querySelector(selector) as HTMLSelectElement;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await nextTick();
}

describe('suggestion fields', () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
    });
    afterEach(() => unmount());

    it('shows only the toggle until the suggestion is turned on', async () => {
        const { root, last } = mountForm(TextFieldForm, BLOCK);
        expect(root.querySelector('[data-field="suggestion-enabled"]')).not.toBeNull();
        expect(root.querySelector('[data-field="suggestion-text"]')).toBeNull();
        await tick(root, '[data-field="suggestion-enabled"]', true);
        expect(last()).toEqual({ ...BLOCK, suggestion: { enabled: true, lists: [] } });
        expect(root.querySelector('[data-field="suggestion-text"]')).not.toBeNull();
    });

    it('writes the prompt, the lists and the templates', async () => {
        const { root, last } = mountForm(TextFieldForm, { ...BLOCK, suggestion: { enabled: true, lists: [] } });
        await type(root, '[data-field="suggestion-text"]', 'Roll one');
        await type(root, '[data-field="suggestion-lists"]', 'folk');
        root.querySelector('[data-field="suggestion-lists"]')?.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Enter' })
        );
        await nextTick();
        (root.querySelector('[data-action="list-add"]') as HTMLElement).click();
        await nextTick();
        await type(root, '[data-field="suggestion-template-0"]', '{folk}!');
        expect(last()).toEqual({
            ...BLOCK,
            suggestion: { enabled: true, lists: ['folk'], text: 'Roll one', templates: ['{folk}!'] }
        });
    });

    it('removes an empty suggestion when turned off, and keeps a filled one disabled', async () => {
        const empty = mountForm(TextFieldForm, { ...BLOCK, suggestion: { enabled: true, lists: [] } });
        await tick(empty.root, '[data-field="suggestion-enabled"]', false);
        expect(empty.last()).toEqual(BLOCK);
        unmount();

        const filled = mountForm(TextListForm, {
            type: 'text-list',
            count: 3,
            bind: 'x',
            suggestion: { enabled: true, lists: ['folk'] }
        });
        await tick(filled.root, '[data-field="suggestion-enabled"]', false);
        expect(filled.last()).toMatchObject({ suggestion: { enabled: false, lists: ['folk'] } });
    });

    it('offers the entry mode on an Input Text List only', () => {
        const field = mountForm(TextFieldForm, { ...BLOCK, suggestion: { enabled: true, lists: [] } });
        expect(field.root.querySelector('[data-field="suggestion-mode"]')).toBeNull();
        unmount();
        const list = mountForm(TextListForm, { ...LIST, suggestion: { enabled: true, lists: [] } });
        expect(list.root.querySelector('[data-field="suggestion-mode"]')).not.toBeNull();
    });

    it('switches a fixed list to one suggestion per entry and edits each entry', async () => {
        const { root, last } = mountForm(TextListForm, { ...LIST, suggestion: { enabled: true, lists: ['folk'] } });
        await choose(root, '[data-field="suggestion-mode"]', 'per-entry');
        expect(last()).toMatchObject({
            suggestion: { enabled: true, mode: 'per-entry', lists: ['folk'], entries: [{ lists: [] }, { lists: [] }] }
        });
        expect(root.querySelector('[data-field="suggestion-lists"]')).toBeNull();
        await type(root, '[data-field="suggestion-entry-1-text"]', 'Your hair');
        expect(last()).toMatchObject({ suggestion: { entries: [{ lists: [] }, { lists: [], text: 'Your hair' }] } });
        await choose(root, '[data-field="suggestion-mode"]', 'same');
        const back = last() as { suggestion: Record<string, unknown> };
        expect('mode' in back.suggestion).toBe(false);
        expect(back.suggestion.entries).toHaveLength(2);
    });

    it('disables "Different per entry" while players can add entries', () => {
        const { root } = mountForm(TextListForm, { ...LIST, growable: true, suggestion: { enabled: true, lists: [] } });
        const select = root.querySelector<HTMLSelectElement>('[data-field="suggestion-mode"]');
        expect(select?.disabled).toBe(true);
        expect(root.textContent).toContain('Players can add entries');
    });

    it('keeps one per-entry suggestion per entry when the count changes', async () => {
        const suggestion = {
            enabled: true,
            mode: 'per-entry',
            lists: [],
            entries: [{ lists: ['folk'] }, { lists: [] }]
        };
        const { root, last } = mountForm(TextListForm, { ...LIST, suggestion });
        await type(root, '[data-field="count"]', '3');
        expect(last()).toMatchObject({
            count: 3,
            suggestion: { entries: [{ lists: ['folk'] }, { lists: [] }, { lists: [] }] }
        });
        expect(root.querySelector('[data-field="suggestion-entry-2-lists"]')).not.toBeNull();
    });
});
