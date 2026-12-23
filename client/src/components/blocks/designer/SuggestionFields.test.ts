import { testStorage } from '@/test/test-storage';
import { useDesignerStore } from '@/store/designer-store';
import { chooseOption, selectValue } from '@/test/select-input-test-helper';
import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick, ref, type Component } from 'vue';
import TextFieldForm from './TextFieldForm.vue';
import TextListForm from './TextListForm.vue';
import { freshPinia, mountComponent } from '@/test/mount-component-test-helper';

const WORLD = {
    schemaVersion: 1,
    id: 'mine',
    name: 'Mine',
    lists: { folk: { label: 'Folk', items: ['elf'] }, land: { items: ['hills'] } },
    paths: [],
    talents: [],
    steps: [{ id: 'one', label: 'One', blocks: [{ type: 'text-field', label: 'Name', bind: 'name' }] }]
};

function mountForm(form: Component, block: unknown) {
    const pinia = freshPinia();
    useDesignerStore().open('mine');
    const current = ref(block);
    const emitted: unknown[] = [];
    const { root, unmount } = mountComponent(
        () =>
            h(form, {
                block: current.value,
                onUpdate: (next: unknown) => {
                    emitted.push(next);
                    current.value = next;
                }
            }),
        { pinia }
    );
    return { root, unmount, last: () => emitted[emitted.length - 1] };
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
    await chooseOption(root.querySelector(selector), value);
}

/** Ticks a list in the picker dialog (teleported to the body) and confirms. */
async function addList(root: HTMLElement, id: string) {
    root.querySelector<HTMLElement>('[data-field="suggestion-lists"]')?.click();
    await nextTick();
    document.querySelector<HTMLElement>(`[data-field="tick-list-${id}"]`)?.click();
    await nextTick();
    document.querySelector<HTMLElement>('[data-pick-lists] [data-action="done"]')?.click();
    await nextTick();
}

describe('suggestion fields', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
    });

    it('offers a suggestion type on an Input Text, (None) by default', async () => {
        const { root, last } = mountForm(TextFieldForm, BLOCK);
        const select = root.querySelector('[data-field="suggestion-type"]');
        expect(selectValue(select)).toBe('none');
        expect(root.querySelector('[data-field="suggestion-enabled"]')).toBeNull();
        expect(root.querySelector('[data-field="suggestion-text"]')).toBeNull();
        await choose(root, '[data-field="suggestion-type"]', 'list');
        expect(last()).toEqual({ ...BLOCK, suggestion: { type: 'list', lists: [] } });
        expect(root.querySelector('[data-field="suggestion-text"]')).not.toBeNull();
        await choose(root, '[data-field="suggestion-type"]', 'none');
        expect(last()).toEqual(BLOCK);
    });

    it('shows a template as a bare box that keeps "Template 1" as its accessible name', async () => {
        const { root } = mountForm(TextFieldForm, {
            ...BLOCK,
            suggestion: { type: 'list', lists: [], templates: ['x'] }
        });
        const input = root.querySelector('[data-field="suggestion-template-0"]') as HTMLInputElement;
        // Templates keep their order: nothing to drag them by
        expect(input.closest('[data-list-row]')?.querySelector('[data-drag-handle]')).toBeNull();
        const label = root.querySelector(`label[for="${input.id}"]`);
        expect(label?.textContent?.trim()).toBe('Template 1');
        expect(label?.classList.contains('sr-only')).toBe(true);
    });

    it('writes the prompt, the lists and the templates of a List Suggestion', async () => {
        const { root, last } = mountForm(TextFieldForm, { ...BLOCK, suggestion: { type: 'list', lists: [] } });
        await type(root, '[data-field="suggestion-text"]', 'Roll one');
        await addList(root, 'folk');
        (root.querySelector('[data-action="list-add"]') as HTMLElement).click();
        await nextTick();
        await type(root, '[data-field="suggestion-template-0"]', '{folk}!');
        expect(last()).toEqual({
            ...BLOCK,
            suggestion: { type: 'list', lists: ['folk'], text: 'Roll one', templates: ['{folk}!'] }
        });
    });

    it('starts a Markov Suggestion with the default badge and instructions', async () => {
        const { root, last } = mountForm(TextFieldForm, { ...BLOCK, suggestion: { type: 'list', lists: ['folk'] } });
        await choose(root, '[data-field="suggestion-type"]', 'markov');
        expect(last()).toEqual({
            ...BLOCK,
            suggestion: {
                type: 'markov',
                badge: 'Name Generator',
                text: expect.stringContaining('_This does not use generative AI._'),
                lists: []
            }
        });
        expect(root.querySelector('[data-field="suggestion-template-0"]')).toBeNull();
        expect(root.querySelector('[data-markov-fields]')).not.toBeNull();
    });

    it("edits a Markov Suggestion's badge, lists and ticked lists", async () => {
        const suggestion = { type: 'markov', lists: [] };
        const { root, last } = mountForm(TextFieldForm, { ...BLOCK, suggestion });
        await type(root, '[data-field="suggestion-badge"]', 'Names');
        await addList(root, 'folk');
        await addList(root, 'land');
        await tick(root, '[data-field="suggestion-ticked-land"]', true);
        expect(last()).toEqual({
            ...BLOCK,
            suggestion: { type: 'markov', badge: 'Names', lists: ['folk', 'land'], ticked: ['land'] }
        });
        await tick(root, '[data-field="suggestion-ticked-land"]', false);
        expect(last()).toEqual({ ...BLOCK, suggestion: { type: 'markov', badge: 'Names', lists: ['folk', 'land'] } });
    });

    it('drops a removed list from the ticked lists', async () => {
        const suggestion = { type: 'markov', lists: ['folk', 'land'], ticked: ['folk', 'land'] };
        const { root, last } = mountForm(TextFieldForm, { ...BLOCK, suggestion });
        root.querySelector<HTMLElement>('[aria-label="Remove list Folk"]')?.click();
        await nextTick();
        expect(last()).toEqual({ ...BLOCK, suggestion: { type: 'markov', lists: ['land'], ticked: ['land'] } });
    });

    it('shows a list the draft lacks as missing, keeps it when picking and lets it be removed', async () => {
        const suggestion = { type: 'list', lists: ['gone', 'land'] };
        const { root, last } = mountForm(TextFieldForm, { ...BLOCK, suggestion });
        expect(root.querySelector<HTMLElement>('[data-chip="land"]')?.dataset.tooltip).toBe('land');
        expect(root.querySelector('[data-chip="gone"] [data-chip-name]')?.textContent?.trim()).toBe('gone (missing)');
        await addList(root, 'folk');
        expect(last()).toMatchObject({ suggestion: { lists: ['gone', 'land', 'folk'] } });
        root.querySelector<HTMLElement>('[data-remove="gone"]')?.click();
        await nextTick();
        expect(last()).toMatchObject({ suggestion: { lists: ['land', 'folk'] } });
        expect(document.activeElement).toBe(root.querySelector('[data-field="suggestion-lists"]'));
    });

    it('keeps an Input Text List on the on/off toggle and removes an empty suggestion when turned off', async () => {
        const empty = mountForm(TextListForm, { ...LIST, suggestion: { enabled: true, lists: [] } });
        expect(empty.root.querySelector('[data-field="suggestion-type"]')).toBeNull();
        await tick(empty.root, '[data-field="suggestion-enabled"]', false);
        expect(empty.last()).toEqual(LIST);
        empty.unmount();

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
        const field = mountForm(TextFieldForm, { ...BLOCK, suggestion: { type: 'list', lists: [] } });
        expect(field.root.querySelector('[data-field="suggestion-mode"]')).toBeNull();
        field.unmount();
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
        const select = root.querySelector<HTMLButtonElement>('[data-field="suggestion-mode"]');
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
