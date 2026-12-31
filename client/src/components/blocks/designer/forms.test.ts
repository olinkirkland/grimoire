import { blockTypes, type BlockTypeName } from '@/blocks/registry';
import { testStorage } from '@/test/test-storage';
import { useDesignerStore } from '@/store/designer-store';
import { chooseOption, selectValue, selectValues } from '@/test/select-input-test-helper';
import { WORLDS_KEY } from '@/utils/storage/storage-util';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { designerForms } from './index';
import { freshPinia, mountComponent } from '@/test/mount-component-test-helper';

const WORLD = {
    schemaVersion: 1,
    id: 'mine',
    name: 'Mine',
    lists: { folk: { label: 'Folk', items: ['elf'] } },
    paths: [],
    talents: [],
    steps: [{ id: 'one', label: 'One', blocks: [{ type: 'text-field', label: 'Name', bind: 'name' }] }]
};

/** Mounts the form of `type` on `block`; returns the root and the blocks it emitted, the last one fed back in. */
function mountForm(type: BlockTypeName, block: unknown) {
    const pinia = freshPinia();
    useDesignerStore().open('mine');
    const current = ref(block);
    const emitted: unknown[] = [];
    const { root, unmount } = mountComponent(
        () =>
            h(designerForms[type], {
                block: current.value,
                onUpdate: (next: unknown) => {
                    emitted.push(next);
                    current.value = next;
                }
            }),
        { pinia }
    );
    return { root, unmount, emitted, last: () => emitted[emitted.length - 1] };
}

async function type(root: HTMLElement, selector: string, value: string) {
    const input = root.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await nextTick();
}

async function choose(root: HTMLElement, selector: string, value: string) {
    const select = root.querySelector(selector) as HTMLSelectElement;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await nextTick();
}

async function chooseSelect(root: HTMLElement, selector: string, value: string) {
    await chooseOption(root.querySelector(selector), value);
}

/** The kind pressed in the button bar named `field`. */
function pressedKind(root: HTMLElement, field: string) {
    return root.querySelector<HTMLElement>(`[data-field="${field}"] [aria-pressed="true"]`)?.dataset.kind;
}

async function pressKind(root: HTMLElement, field: string, kind: string) {
    root.querySelector<HTMLElement>(`[data-field="${field}"] [data-kind="${kind}"]`)?.click();
    await nextTick();
}

/** Opens the list picker with the button named `field` and clicks a list in it. */
async function pickList(root: HTMLElement, field: string, id: string) {
    root.querySelector<HTMLElement>(`[data-field="${field}"]`)?.click();
    await nextTick();
    document.querySelector<HTMLElement>(`[data-pick-lists] [data-data-item="list-${id}"] button`)?.click();
    await nextTick();
}

describe('designer block forms', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
    });

    it('shows every form for a missing, empty or wrongly typed block without failing', () => {
        const junk = (type: string) => ({
            type,
            label: 3,
            source: { a: 1 },
            lists: 'x',
            stats: 'none',
            count: '3',
            placeholders: [1, null],
            kind: 'dice'
        });
        for (const { type } of blockTypes) {
            for (const block of [undefined, 'junk', {}, junk(type)]) {
                const { root, unmount } = mountForm(type, block);
                expect(root.querySelector(`[data-designer-form="${type}"]`), type).not.toBeNull();
                unmount();
            }
        }
    });

    it('writes text, removes an emptied optional field and keeps unknown keys', async () => {
        const { root, last } = mountForm('text', { type: 'text', body: 'Hi', extra: true });
        root.querySelector<HTMLElement>('[data-markdown="variable"]')?.click();
        await nextTick();
        expect(document.querySelector('[data-variable-modal] [data-option="name"]')).not.toBeNull();
        document.querySelector<HTMLElement>('[data-variable-modal] [data-action="cancel"]')?.click();
        await nextTick();
        expect(root.querySelector('[data-field="title"]')).toBeNull();
        await type(root, '[data-field="badge"]', 'Read first');
        expect(last()).toEqual({ type: 'text', body: 'Hi', extra: true, badge: 'Read first' });
        await type(root, '[data-field="badge"]', '');
        expect(last()).toEqual({ type: 'text', body: 'Hi', extra: true });
    });

    it.each([
        ['plus-minus' as const, { type: 'plus-minus' }, 2],
        ['stats' as const, { type: 'stats', stats: [{ id: 'brawn', label: 'Brawn' }] }, 1]
    ])('edits the formatted texts of a %s block as rich text, with variables', (type, block, count) => {
        const { root } = mountForm(type, block);
        expect(root.querySelectorAll('[data-markdown-field]')).toHaveLength(count);
        expect(root.querySelectorAll('[data-markdown="bold"]')).toHaveLength(count);
        expect(root.querySelectorAll('[data-markdown="variable"]')).toHaveLength(count);
    });

    it('enables the badge color only while the badge has text, and resets it when emptied', async () => {
        const { root, last } = mountForm('text', { type: 'text', body: 'Hi', badgeColor: 'primary' });
        const select = () => root.querySelector<HTMLButtonElement>('[data-field="badgeColor"]');
        const values = () => selectValues(select());
        expect(select()?.disabled).toBe(true);
        expect(selectValue(select())).toBe('');
        await type(root, '[data-field="badge"]', '   ');
        expect(last()).not.toHaveProperty('badgeColor');
        expect(select()?.disabled).toBe(true);
        await type(root, '[data-field="badge"]', 'Read first');
        expect(select()?.disabled).toBe(false);
        expect(await values()).toEqual(['primary', 'secondary', 'surface']);
        expect(selectValue(select())).toBe('surface');
        await chooseSelect(root, '[data-field="badgeColor"]', 'primary');
        expect(last()).toMatchObject({ badge: 'Read first', badgeColor: 'primary' });
        await type(root, '[data-field="badge"]', '');
        expect(last()).toEqual({ type: 'text', body: 'Hi' });
        expect(select()?.disabled).toBe(true);
        expect(selectValue(select())).toBe('');
        expect(select()?.textContent?.trim()).toBe('(none)');
    });

    it('writes whole numbers and removes an emptied number', async () => {
        const { root, last } = mountForm('tracker', { type: 'tracker', label: 'Use', kind: 'boxes', count: 1 });
        await type(root, '[data-field="growth"]', '2');
        expect(last()).toMatchObject({ growth: 2 });
        await type(root, '[data-field="growth"]', '');
        expect(last()).not.toHaveProperty('growth');
        expect(root.querySelector<HTMLInputElement>('[data-field="count"]')?.min).toBe('0');
    });

    it('ticks and unticks an optional setting', async () => {
        const { root, last } = mountForm('text-list', { type: 'text-list', count: 2, bind: 'list' });
        const box = root.querySelector('[data-field="growable"]') as HTMLInputElement;
        box.checked = true;
        box.dispatchEvent(new Event('change'));
        expect(last()).toMatchObject({ growable: true });
        box.checked = false;
        box.dispatchEvent(new Event('change'));
        expect(last()).not.toHaveProperty('growable');
    });

    it.each([
        'choice',
        'text-field',
        'text-list',
        'image-picker',
        'path-picker',
        'talent-picker',
        'plus-minus',
        'stats'
    ] as const)('ticks Required on a %s block, off by default', (type) => {
        const { root, last } = mountForm(type, { type, bind: 'pick' });
        const box = root.querySelector('[data-field="required"]') as HTMLInputElement;
        expect(box.checked).toBe(false);
        box.checked = true;
        box.dispatchEvent(new Event('change'));
        expect(last()).toMatchObject({ required: true });
        box.checked = false;
        box.dispatchEvent(new Event('change'));
        expect(last()).not.toHaveProperty('required');
    });

    it('picks the design of a Choice block, tiles unless set', async () => {
        const { root, last } = mountForm('choice', { type: 'choice', source: 'lists.folk', bind: 'pick' });
        const button = (design: string) => root.querySelector<HTMLElement>(`[data-design="${design}"]`);
        expect(button('tiles')?.getAttribute('aria-pressed')).toBe('true');
        button('list')?.click();
        await nextTick();
        expect(last()).toMatchObject({ design: 'list' });
        expect(button('list')?.getAttribute('aria-pressed')).toBe('true');
        expect(button('tiles')?.getAttribute('aria-pressed')).toBe('false');
    });

    it('picks the kind of a source, then a list by name in the dialog or an earlier answer', async () => {
        const { root, last } = mountForm('choice', { type: 'choice', source: 'name', bind: 'pick' });
        const list = () => root.querySelector('[data-field="source-0-list"]')?.textContent?.trim();
        const kinds = [...root.querySelectorAll<HTMLElement>('[data-field="source-0-kind"] button')];
        expect(kinds.map((button) => button.dataset.kind)).toEqual(['list', 'bind']);
        expect(pressedKind(root, 'source-0-kind')).toBe('bind');
        await pressKind(root, 'source-0-kind', 'list');
        expect(list()).toBe('Pick a list');
        await pickList(root, 'source-0-list', 'folk');
        expect(last()).toMatchObject({ source: 'lists.folk' });
        expect(list()).toBe('Folk');
        await pressKind(root, 'source-0-kind', 'list');
        expect(last()).toMatchObject({ source: 'lists.folk' });
        await pressKind(root, 'source-0-kind', 'bind');
        const options = [...root.querySelectorAll<HTMLOptionElement>('[data-field="source-0-bind"] option')];
        expect(options.map((option) => option.value)).toContain('name');
        expect(options.map((option) => option.value)).not.toContain('pick');
        await choose(root, '[data-field="source-0-bind"]', '__other__');
        await type(root, '[data-field-other="source-0-bind"]', 'later');
        expect(last()).toMatchObject({ source: 'later' });
    });

    it('shows the kind of the source that takes a removed row’s place', async () => {
        const { root, last } = mountForm('choice', {
            type: 'choice',
            source: ['lists.folk', '', 'name'],
            bind: 'pick'
        });
        const kind = () => pressedKind(root, 'source-0-kind');
        const remove = async () => {
            root.querySelector<HTMLElement>('[data-list="source"] [data-action="list-remove"]')?.click();
            await nextTick();
        };
        await remove();
        expect(last()).toMatchObject({ source: ['', 'name'] });
        expect(kind()).toBe('list');
        await remove();
        expect(kind()).toBe('bind');
    });

    it('picks the one source of a Pick and Reject block', async () => {
        const { root, last } = mountForm('plus-minus', { type: 'plus-minus', source: 'name', bind: 'pick' });
        expect(pressedKind(root, 'source-kind')).toBe('bind');
        await pressKind(root, 'source-kind', 'list');
        expect(last()).not.toHaveProperty('source');
        await pickList(root, 'source-list', 'folk');
        expect(last()).toMatchObject({ source: 'lists.folk' });
    });

    it('stores one source as a string and several as a list; none removes it', async () => {
        const { root, last } = mountForm('choice', { type: 'choice', source: 'name', bind: 'pick' });
        (root.querySelector('[data-action="list-add"]') as HTMLElement).click();
        await nextTick();
        await pickList(root, 'source-1-list', 'folk');
        expect(last()).toMatchObject({ source: ['name', 'lists.folk'] });
        expect(root.querySelector('[data-action="list-up"], [data-action="list-down"]')).toBeNull();
        expect(root.querySelectorAll('[data-list="source"] [data-drag-handle]')).toHaveLength(2);
        (root.querySelector('[data-action="list-remove"]') as HTMLElement).click();
        await nextTick();
        expect(last()).toMatchObject({ source: 'lists.folk' });
        (root.querySelector('[data-action="list-remove"]') as HTMLElement).click();
        await nextTick();
        expect(last()).not.toHaveProperty('source');
    });

    it('shows a source list the draft does not have as missing', () => {
        const { root } = mountForm('choice', { type: 'choice', source: 'lists.gone', bind: 'pick' });
        expect(root.querySelector('[data-field="source-0-list"]')?.textContent?.trim()).toBe('gone (missing)');
    });

    it('picks where payloads go from the draft binds, and removes it when set back to none', async () => {
        const { root, last } = mountForm('choice', { type: 'choice', source: 'lists.folk', bind: 'pick' });
        const select = () => root.querySelector<HTMLSelectElement>('select[data-field="payloadTarget"]');
        const options = Array.from(select()?.options ?? []).map((option) => option.value);
        expect(options).toEqual(expect.arrayContaining(['', 'name']));
        expect(options).not.toContain('pick');
        expect(root.textContent).toContain('Payload goes to');
        await choose(root, 'select[data-field="payloadTarget"]', 'name');
        expect(last()).toMatchObject({ payloadTarget: 'name' });
        await choose(root, 'select[data-field="payloadTarget"]', '');
        expect(last()).not.toHaveProperty('payloadTarget');
    });

    it('edits the stats list', async () => {
        const { root, last } = mountForm('stats', {
            type: 'stats',
            stats: [{ id: 'str', label: 'Strength' }],
            base: 1,
            points: 2,
            max: 3,
            bind: 'stats'
        });
        (root.querySelector('[data-action="list-add"]') as HTMLElement).click();
        await nextTick();
        expect(last()).toMatchObject({
            stats: [
                { id: 'str', label: 'Strength' },
                { id: '', label: '' }
            ]
        });
        const inputs = root.querySelectorAll<HTMLInputElement>('[data-list="stats"] li:nth-child(2) input');
        inputs[0].value = 'Wits';
        inputs[0].dispatchEvent(new Event('input'));
        await nextTick();
        expect(last()).toMatchObject({ stats: [{ id: 'str' }, { id: '', label: 'Wits' }] });
    });
});
