import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import i18n from '@/i18n/locale';
import type { ComboOption } from '@/utils/combo-box';
import ComboBox from './ComboBox.vue';

let root: HTMLElement;
let app: ReturnType<typeof createApp> | undefined;

async function mount(initial: string[], options: (string | ComboOption)[], allowCustom = false) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const value = ref(initial);
    const selected: string[] = [];
    app = createApp({
        render: () =>
            h(ComboBox, {
                label: 'Tags',
                value: value.value,
                options,
                allowCustom,
                removeLabel: 'Remove',
                chipAction: 'Search',
                onUpdate: (values: string[]) => (value.value = values),
                onSelect: (chosen: string) => selected.push(chosen)
            })
    });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    return { value, selected };
}

const input = () => root.querySelector<HTMLInputElement>('input') as HTMLInputElement;
const chips = () => [...root.querySelectorAll('[data-chip-name]')].map((el) => el.textContent?.trim());
const shown = () =>
    root.querySelector<HTMLElement>('[role="listbox"]')?.style.display === 'none'
        ? []
        : [...root.querySelectorAll('[role="option"]')].map((el) => el.textContent?.trim());

async function type(text: string) {
    input().dispatchEvent(new Event('focus'));
    input().value = text;
    input().dispatchEvent(new Event('input'));
    await nextTick();
}

async function key(name: string, init: KeyboardEventInit = {}, target: Element = input()) {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, ...init }));
    await nextTick();
    await nextTick();
}

afterEach(() => {
    app?.unmount();
    root.remove();
});

describe('ComboBox', () => {
    it('is a combobox tied to its listbox', async () => {
        await mount([], ['magic', 'martial']);
        expect(input().getAttribute('role')).toBe('combobox');
        expect(input().getAttribute('aria-expanded')).toBe('false');
        await type('ma');
        expect(input().getAttribute('aria-expanded')).toBe('true');
        expect(root.querySelector('[role="listbox"]')?.id).toBe(input().getAttribute('aria-controls'));
    });

    it('lists matching options that are not yet chosen', async () => {
        await mount(['martial'], ['martial', 'magic', 'names']);
        await type('');
        expect(shown()).toEqual(['magic', 'names']);
        await type('MA');
        expect(shown()).toEqual(['magic']);
        await key('Escape');
        expect(shown()).toEqual([]);
    });

    it('adds with a click or the arrow keys and Enter, and clears the input', async () => {
        const { value } = await mount([], ['magic', 'names', 'stealth'], true);
        await type('');
        root.querySelector<HTMLElement>('[data-option="names"]')?.click();
        await nextTick();
        expect(value.value).toEqual(['names']);
        await type('');
        await key('ArrowDown');
        await key('ArrowDown');
        const active = input().getAttribute('aria-activedescendant');
        expect(root.querySelector(`#${CSS.escape(active ?? '')}`)?.textContent?.trim()).toBe('stealth');
        await key('Enter');
        expect(value.value).toEqual(['names', 'stealth']);
        expect(input().value).toBe('');
    });

    it('adds custom text only when allowed', async () => {
        const custom = await mount([], ['magic'], true);
        await type('  fresh ');
        await key('Enter');
        await type('fresh');
        await key('Enter');
        expect(custom.value.value).toEqual(['fresh']);
        app?.unmount();
        root.remove();

        const fixed = await mount([], ['magic']);
        await type('fresh');
        await key('Enter');
        expect(fixed.value.value).toEqual([]);
        await type('mag');
        await key('Enter');
        expect(fixed.value.value).toEqual(['magic']);
    });

    it('shows labels and stores values', async () => {
        const { value } = await mount(
            ['folk'],
            [
                { value: 'folk', label: 'Folk names' },
                { value: 'land', label: 'Lands' }
            ]
        );
        expect(chips()).toEqual(['Folk names']);
        await type('lan');
        expect(shown()).toEqual(['Lands']);
        await key('Enter');
        expect(value.value).toEqual(['folk', 'land']);
    });

    it('removes with a chip’s × or Backspace in an empty input', async () => {
        const { value } = await mount(['a', 'b', 'c'], []);
        expect(root.querySelector('[data-remove="a"]')?.getAttribute('aria-label')).toBe('Remove a');
        root.querySelector<HTMLButtonElement>('[data-remove="a"]')?.click();
        await nextTick();
        expect(value.value).toEqual(['b', 'c']);
        await type('x');
        await key('Backspace');
        expect(value.value).toEqual(['b', 'c']);
        await type('');
        await key('Backspace');
        expect(value.value).toEqual(['b']);
        expect(chips()).toEqual(['b']);
    });

    it('reorders chips with Alt and the arrow keys', async () => {
        const { value } = await mount(['a', 'b', 'c'], []);
        const chip = root.querySelector('[data-chip="a"]');
        expect(chip?.getAttribute('tabindex')).toBe('0');
        expect(chip?.getAttribute('aria-label')).toBe('Reorder a');
        await key('ArrowRight', { altKey: true }, chip as Element);
        expect(value.value).toEqual(['b', 'a', 'c']);
        await key('ArrowLeft', { altKey: true }, root.querySelector('[data-chip="a"]') as Element);
        expect(value.value).toEqual(['a', 'b', 'c']);
        await key('ArrowRight', { altKey: true }, root.querySelector('[data-chip="a"] [data-chip-name]') as Element);
        expect(value.value).toEqual(['b', 'a', 'c']);
        await key('ArrowLeft', { altKey: true }, root.querySelector('[data-chip="b"] [data-chip-name]') as Element);
        expect(value.value).toEqual(['b', 'a', 'c']);
        await key('ArrowLeft', { altKey: true }, root.querySelector('[data-chip="c"] [data-remove]') as Element);
        expect(value.value).toEqual(['b', 'c', 'a']);
    });

    it('emits select when a chip’s name is clicked', async () => {
        const { selected, value } = await mount(['a'], []);
        root.querySelector<HTMLButtonElement>('[data-chip="a"] [data-chip-name]')?.click();
        expect(selected).toEqual(['a']);
        expect(value.value).toEqual(['a']);
    });
});
