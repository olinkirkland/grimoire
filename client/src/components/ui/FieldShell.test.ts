import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import FieldShell from './FieldShell.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

function mountField(props: {
    label: string;
    optional?: boolean;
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
    it('puts the label above as plain text, and "optional" small under the field', () => {
        const { el } = mountField({ label: 'Badge', optional: true });
        const label = el.querySelector('.field__label');
        expect(label?.textContent?.trim()).toBe('Badge');
        expect(label?.querySelector('small')).toBeNull();
        const optional = el.querySelector('.field__optional');
        expect(optional?.tagName).toBe('SMALL');
        expect(optional?.textContent).toBe('optional');
        expect(optional?.classList.contains('field-note')).toBe(true);
        // after the input, not beside the label
        expect(el.querySelector('input')?.compareDocumentPosition(optional as Node)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING
        );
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

    it('orders the error, "optional" and hint under the field', () => {
        const { root } = mountComponent(() =>
            h(FieldShell, { label: 'A', optional: true, hint: 'Help', error: 'Bad' }, () => h('input'))
        );
        const order = Array.from(root.querySelectorAll('.field__error, .field__optional, .field__hint')).map((node) =>
            [...node.classList].find((name) => name.startsWith('field__'))
        );
        expect(order).toEqual(['field__error', 'field__optional', 'field__hint']);
    });

    it('puts a hint in a panel with an info icon, and shows no panel without one', () => {
        const { el, unmount } = mountField({ label: 'Bind', hint: 'Where the answer is stored.' });
        const panel = el.querySelector('.field__hint');
        expect(panel?.querySelector('i.fa-info-circle')).not.toBeNull();
        expect(panel?.textContent).toContain('Where the answer is stored.');
        unmount();
        const bare = mountField({ label: 'Name' });
        expect(bare.el.querySelector('.field__hint')).toBeNull();
    });
});
