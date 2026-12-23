// Test helpers that drive ui/SelectInput (a combobox button and a listbox teleported to the body) the way a user
// does, so tests don't depend on its markup. `select` is the trigger, e.g. found by its `data-field`.
import { nextTick } from 'vue';

export interface SelectEntry {
    value: string;
    label: string;
}

function trigger(select: Element | null | undefined): HTMLButtonElement {
    if (!(select instanceof HTMLButtonElement) || select.getAttribute('role') !== 'combobox') {
        throw new Error('not a SelectInput trigger');
    }
    return select;
}

/** The value the select shows (`''` for none). */
export function selectValue(select: Element | null | undefined): string {
    return trigger(select).dataset.value ?? '';
}

/** The select's open listbox, or null when it's closed. */
export function selectListbox(select: Element | null | undefined): HTMLElement | null {
    const id = trigger(select).getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
}

/** Opens the select with a click (when it's closed) and returns its listbox. */
export async function openSelect(select: Element | null | undefined): Promise<HTMLElement> {
    const button = trigger(select);
    if (!selectListbox(button)) button.click();
    await nextTick();
    const listbox = selectListbox(button);
    if (!listbox) throw new Error('the select did not open');
    return listbox;
}

/** The entries the select offers, in order, read by opening it; it's closed again afterward. */
export async function selectEntries(select: Element | null | undefined): Promise<SelectEntry[]> {
    const button = trigger(select);
    const listbox = await openSelect(button);
    const entries = [...listbox.querySelectorAll<HTMLElement>('[role="option"]')].map((option) => ({
        value: option.dataset.option ?? '',
        label: option.textContent?.trim() ?? ''
    }));
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    return entries;
}

/** The values the select offers, in order. */
export async function selectValues(select: Element | null | undefined): Promise<string[]> {
    return (await selectEntries(select)).map((entry) => entry.value);
}

/** Opens the select and clicks the option with this value. */
export async function chooseOption(select: Element | null | undefined, value: string): Promise<void> {
    const listbox = await openSelect(select);
    const option = [...listbox.querySelectorAll<HTMLElement>('[role="option"]')].find(
        (element) => element.dataset.option === value
    );
    if (!option) throw new Error(`the select offers no option ${value}`);
    option.click();
    await nextTick();
}
