import i18n from '@/i18n/locale';
import { chooseOption, selectEntries, selectListbox, selectValue } from '@/utils/select-input-test-helper';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import SelectInput, { type SelectOption } from './SelectInput.vue';

const OPTIONS: SelectOption[] = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'blueberry', label: 'Blueberry' },
    { value: 'cherry', label: 'Cherry' }
];

let root: HTMLElement;
let app: ReturnType<typeof createApp> | undefined;

async function mount(initial: unknown, props: Record<string, unknown> = {}) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const value = ref(initial);
    const emitted: (string | undefined)[] = [];
    app = createApp({
        render: () =>
            h(SelectInput, {
                label: 'Fruit',
                name: 'fruit',
                value: value.value,
                options: OPTIONS,
                ...props,
                onUpdate: (next: string | undefined) => {
                    emitted.push(next);
                    value.value = next;
                }
            })
    });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    return { value, emitted };
}

const trigger = () => root.querySelector<HTMLButtonElement>('[data-field="fruit"]') as HTMLButtonElement;
const listbox = () => selectListbox(trigger());
const activeLabel = () => {
    const id = trigger().getAttribute('aria-activedescendant');
    return id ? document.getElementById(id)?.textContent?.trim() : undefined;
};

async function key(name: string, init: KeyboardEventInit = {}) {
    trigger().dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }));
    await nextTick();
}

afterEach(() => {
    app?.unmount();
    app = undefined;
    root?.remove();
});

describe('SelectInput', () => {
    it('shows the chosen label on a combobox button wired to its label and listbox', async () => {
        await mount('banana');
        const button = trigger();
        expect(button.getAttribute('role')).toBe('combobox');
        expect(button.getAttribute('aria-haspopup')).toBe('listbox');
        expect(button.getAttribute('aria-expanded')).toBe('false');
        expect(button.textContent?.trim()).toBe('Banana');
        const [labelId, valueId] = (button.getAttribute('aria-labelledby') ?? '').split(' ');
        expect(document.getElementById(labelId)?.textContent).toContain('Fruit');
        expect(document.getElementById(valueId)?.textContent).toBe('Banana');
        button.click();
        await nextTick();
        expect(button.getAttribute('aria-expanded')).toBe('true');
        expect(listbox()?.getAttribute('role')).toBe('listbox');
        expect(listbox()?.getAttribute('aria-labelledby')).toBe(labelId);
        expect(button.getAttribute('aria-controls')).toBe(listbox()?.id);
        // The listbox is teleported out of the field, so scrolling drawers don't clip it.
        expect(root.contains(listbox())).toBe(false);
        expect(activeLabel()).toBe('Banana');
        const options = [...(listbox()?.querySelectorAll('[role="option"]') ?? [])];
        expect(options.map((option) => option.getAttribute('aria-selected'))).toEqual([
            'false',
            'true',
            'false',
            'false'
        ]);
    });

    it('keeps a hidden label as the accessible name', async () => {
        await mount('apple', { hideLabel: true });
        const labelId = trigger().getAttribute('aria-labelledby')?.split(' ')[0] ?? '';
        const label = document.getElementById(labelId);
        expect(label?.textContent).toContain('Fruit');
        expect(label?.querySelector('.sr-only')).not.toBeNull();
    });

    it('picks with a click, closes and keeps focus on the button', async () => {
        const { emitted } = await mount('apple');
        trigger().focus();
        await chooseOption(trigger(), 'cherry');
        expect(emitted).toEqual(['cherry']);
        expect(selectValue(trigger())).toBe('cherry');
        expect(listbox()).toBeNull();
        expect(document.activeElement).toBe(trigger());
    });

    it('does not emit when the chosen option is picked again', async () => {
        const { emitted } = await mount('apple');
        await chooseOption(trigger(), 'apple');
        expect(emitted).toEqual([]);
    });

    it('closes on a click outside', async () => {
        await mount('apple');
        trigger().click();
        await nextTick();
        expect(listbox()).not.toBeNull();
        document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        await nextTick();
        expect(listbox()).toBeNull();
    });

    it.each(['Enter', ' ', 'ArrowDown', 'ArrowUp'])('opens with %j on the current value', async (name) => {
        await mount('blueberry');
        await key(name);
        expect(listbox()).not.toBeNull();
        expect(activeLabel()).toBe('Blueberry');
    });

    it('opens with Alt+ArrowDown, and Alt+ArrowUp picks', async () => {
        const { emitted } = await mount('apple');
        await key('ArrowDown', { altKey: true });
        expect(listbox()).not.toBeNull();
        await key('ArrowDown');
        await key('ArrowUp', { altKey: true });
        expect(listbox()).toBeNull();
        expect(emitted).toEqual(['banana']);
    });

    it('moves with arrows, Home and End, and picks with Enter or Space', async () => {
        const { emitted } = await mount('apple');
        await key('Enter');
        await key('ArrowDown');
        await key('ArrowDown');
        expect(activeLabel()).toBe('Blueberry');
        await key('End');
        expect(activeLabel()).toBe('Cherry');
        await key('ArrowDown');
        expect(activeLabel()).toBe('Cherry');
        await key('Home');
        expect(activeLabel()).toBe('Apple');
        await key('ArrowUp');
        expect(activeLabel()).toBe('Apple');
        await key('ArrowDown');
        await key('Enter');
        expect(emitted).toEqual(['banana']);
        expect(listbox()).toBeNull();
        await key(' ');
        await key('ArrowDown');
        await key(' ');
        expect(emitted).toEqual(['banana', 'blueberry']);
    });

    it('jumps to an option by typed letters and cycles a repeated letter', async () => {
        await mount('apple');
        await key('b');
        expect(listbox()).not.toBeNull();
        expect(activeLabel()).toBe('Banana');
        await key('l');
        expect(activeLabel()).toBe('Blueberry');
    });

    it('closes with Escape without picking, and stops Escape from reaching a modal', async () => {
        const { emitted } = await mount('apple');
        let reached = false;
        root.addEventListener('keydown', () => (reached = true));
        await key('Enter');
        await key('ArrowDown');
        reached = false;
        await key('Escape');
        expect(listbox()).toBeNull();
        expect(reached).toBe(false);
        expect(emitted).toEqual([]);
        // Closed, Escape is left to the modal around it.
        await key('Escape');
        expect(reached).toBe(true);
    });

    it('closes with Tab without picking', async () => {
        const { emitted } = await mount('apple');
        await key('ArrowDown');
        await key('ArrowDown');
        await key('Tab');
        expect(listbox()).toBeNull();
        expect(emitted).toEqual([]);
    });

    it('offers "(none)" for an optional field and emits undefined for it', async () => {
        const { emitted } = await mount('banana', { optional: true });
        expect((await selectEntries(trigger()))[0]).toEqual({ value: '', label: '(none)' });
        await chooseOption(trigger(), '');
        expect(emitted).toEqual([undefined]);
        expect(trigger().textContent?.trim()).toBe('(none)');
    });

    it('shows "(none)" when a required field has no value yet', async () => {
        await mount(undefined);
        expect(trigger().textContent?.trim()).toBe('(none)');
        expect((await selectEntries(trigger())).map((entry) => entry.value)).toEqual([
            '',
            'apple',
            'banana',
            'blueberry',
            'cherry'
        ]);
    });

    it('keeps a stored value that is not an option, marked', async () => {
        await mount('durian');
        expect(trigger().textContent?.trim()).toBe('durian (not an option)');
        expect((await selectEntries(trigger()))[0]).toEqual({ value: 'durian', label: 'durian (not an option)' });
    });

    it('does not open while disabled', async () => {
        await mount('apple', { disabled: true });
        expect(trigger().disabled).toBe(true);
        trigger().click();
        await key('ArrowDown');
        await key('b');
        expect(listbox()).toBeNull();
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('turns the chevron up while open', async () => {
        await mount('apple');
        expect(trigger().classList.contains('select-input--open')).toBe(false);
        trigger().click();
        await nextTick();
        expect(trigger().classList.contains('select-input--open')).toBe(true);
        expect(trigger().querySelector('.fa-chevron-down')).not.toBeNull();
    });
});
