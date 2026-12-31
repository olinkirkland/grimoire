import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import FieldShell from './FieldShell.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

function mountField(props: {
    label: string;
    hint?: string;
    inline?: boolean;
    hideLabel?: boolean;
    labelFor?: string;
    dropdown?: boolean;
}) {
    const { root, unmount } = mountComponent(() => h(FieldShell, props, () => h('input')));
    return { el: root.firstElementChild as HTMLElement, unmount };
}

describe('FieldShell', () => {
    it('puts the label above as plain text', () => {
        const { el } = mountField({ label: 'Badge' });
        const label = el.querySelector('.field__label');
        expect(label?.textContent?.trim()).toBe('Badge');
        expect(label?.querySelector('small')).toBeNull();
    });

    it('draws an inline label as a segment inside the field box, before the control', () => {
        const { el } = mountField({ label: 'Name', inline: true });
        const box = el.querySelector('[data-field-box]');
        expect(box?.querySelector('.field__tag')?.textContent?.trim()).toBe('Name');
        expect(box?.querySelector('input')).not.toBeNull();
        expect(el.querySelector('.field__label')).toBeNull();
    });

    it("gives only the label of a typed field the text cursor, not a dropdown's", () => {
        const typed = mountField({ label: 'Name', inline: true, labelFor: 'a' }).el;
        expect(typed.querySelector('.field__tag')?.classList.contains('field__tag--text')).toBe(true);
        const dropdown = mountField({ label: 'Kind', inline: true, labelFor: 'b', dropdown: true }).el;
        expect(dropdown.querySelector('.field__tag')?.classList.contains('field__tag--text')).toBe(false);
    });

    it('draws no segment when the label is hidden, but keeps it for assistive tech', () => {
        const { el } = mountField({ label: 'Name', inline: true, hideLabel: true });
        expect(el.querySelector('[data-field-box], .field__tag')).toBeNull();
        expect(el.querySelector('.field__label')?.classList.contains('sr-only')).toBe(true);
    });

    it('puts the error before the hint, under the field', () => {
        const { root } = mountComponent(() =>
            h(FieldShell, { label: 'A', hint: 'Help', error: 'Bad' }, () => h('input'))
        );
        const order = Array.from(root.querySelectorAll('.field__error, .field__hint')).map((node) =>
            [...node.classList].find((name) => name.startsWith('field__'))
        );
        expect(order).toEqual(['field__error', 'field__hint']);
    });

    it('puts a hint in a panel, and shows no panel without one', () => {
        const { el, unmount } = mountField({ label: 'Bind', hint: 'Where the answer is stored.' });
        const panel = el.querySelector('.field__hint');
        expect(panel?.textContent).toContain('Where the answer is stored.');
        // The panel brings its own space, so nothing around it has a gap.
        expect(panel?.classList.contains('mt-5.5')).toBe(true);
        expect(panel?.parentElement?.className).not.toContain('gap-');
        unmount();
        const bare = mountField({ label: 'Name' });
        expect(bare.el.querySelector('.field__hint')).toBeNull();
    });
});
