import { blockTypes, type BlockTypeName } from '@/blocks/registry';
import { testStorage } from '@/utils/test-storage';
import i18n from '@/i18n/locale';
import { useDesignerStore } from '@/store/designer-store';
import { chooseOption, selectValue, selectValues } from '@/utils/select-input-test-helper';
import { WORLDS_KEY } from '@/utils/storage-util';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import { designerForms } from './index';

const WORLD = {
    schemaVersion: 1,
    id: 'mine',
    name: 'Mine',
    lists: { folk: { label: 'Folk', items: ['elf'] } },
    paths: [],
    talents: [],
    steps: [{ id: 'one', label: 'One', blocks: [{ type: 'text-field', label: 'Name', bind: 'name' }] }]
};

let unmount: () => void = () => {};

/** Mounts the form of `type` on `block`; returns the root and the blocks it emitted, the last one fed back in. */
function mountForm(type: BlockTypeName, block: unknown) {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    useDesignerStore().open('mine');
    const current = ref(block);
    const emitted: unknown[] = [];
    const app = createApp({
        render: () =>
            h(designerForms[type], {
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
    return { root, emitted, last: () => emitted[emitted.length - 1] };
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

describe('designer block forms', () => {
    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WORLD]));
    });
    afterEach(() => unmount());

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
                const { root } = mountForm(type, block);
                expect(root.querySelector(`[data-designer-form="${type}"]`), type).not.toBeNull();
                unmount();
            }
        }
    });

    it('writes text, removes an emptied optional field and keeps unknown keys', async () => {
        const { root, last } = mountForm('text', { type: 'text', body: 'Hi', extra: true });
        expect(root.querySelector('[data-field="title"]')).toBeNull();
        await type(root, '[data-field="badge"]', 'Read first');
        expect(last()).toEqual({ type: 'text', body: 'Hi', extra: true, badge: 'Read first' });
        await type(root, '[data-field="badge"]', '');
        expect(last()).toEqual({ type: 'text', body: 'Hi', extra: true });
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

    it('offers the draft lists, paths and binds as sources, with a free-text fallback', async () => {
        const { root, last } = mountForm('choice', { type: 'choice', source: 'lists.folk', bind: 'pick' });
        const options = Array.from(root.querySelectorAll('[data-list="source"] select option')).map(
            (option) => (option as HTMLOptionElement).value
        );
        expect(options).toEqual(expect.arrayContaining(['paths', 'lists.folk', 'name']));
        expect(options).not.toContain('pick');
        await choose(root, '[data-list="source"] select', '__other__');
        await type(root, '[data-list="source"] input', 'lists.mood');
        expect(last()).toMatchObject({ source: 'lists.mood' });
    });

    it('stores one source as a string and several as a list; none removes it', async () => {
        const { root, last } = mountForm('choice', { type: 'choice', source: 'paths', bind: 'pick' });
        (root.querySelector('[data-action="list-add"]') as HTMLElement).click();
        await nextTick();
        await choose(root, '[data-list="source"] li:nth-child(2) select', 'lists.folk');
        expect(last()).toMatchObject({ source: ['paths', 'lists.folk'] });
        expect(root.querySelector('[data-action="list-up"], [data-action="list-down"]')).toBeNull();
        expect(root.querySelectorAll('[data-list="source"] [data-drag-handle]')).toHaveLength(2);
        (root.querySelector('[data-action="list-remove"]') as HTMLElement).click();
        await nextTick();
        expect(last()).toMatchObject({ source: 'lists.folk' });
        (root.querySelector('[data-action="list-remove"]') as HTMLElement).click();
        await nextTick();
        expect(last()).not.toHaveProperty('source');
    });

    it('shows a reference the draft does not offer in the free-text input', () => {
        const { root } = mountForm('choice', { type: 'choice', source: 'lists.gone', bind: 'pick' });
        expect(root.querySelector<HTMLInputElement>('[data-list="source"] input')?.value).toBe('lists.gone');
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
