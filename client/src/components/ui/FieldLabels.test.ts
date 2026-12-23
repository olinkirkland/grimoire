import { mountComponent } from '@/utils/mount-component-test-helper';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import NumberInput from './NumberInput.vue';
import RefInput from './RefInput.vue';
import SelectInput from './SelectInput.vue';
import TextInput from './TextInput.vue';

// The inline label of the one-line fields: a segment inside the field that names its control.
function mountOne(component: unknown, props: Record<string, unknown>) {
    const { root } = mountComponent(() => h(component as never, { label: 'Thing', value: '', ...props }));
    return root;
}

function namedBy(root: HTMLElement, control: Element) {
    const tag = root.querySelector('.field__tag') as HTMLElement;
    const forId = tag.getAttribute('for');
    if (forId) return forId === control.id;
    return control.getAttribute('aria-labelledby')?.split(' ').includes(tag.id) ?? false;
}

describe('inline labels', () => {
    it.each([
        ['TextInput', TextInput, 'input', {}],
        ['NumberInput', NumberInput, 'input', {}],
        ['SelectInput', SelectInput, 'button', { options: [{ value: 'a', label: 'A' }] }],
        ['RefInput', RefInput, 'select', { options: ['a'] }]
    ])('%s shows its label in a segment that names the control', (_name, component, selector, props) => {
        const root = mountOne(component, props);
        const control = root.querySelector(`.field__box ${selector}`) as Element;
        expect(control).not.toBeNull();
        expect(root.querySelector('.field__tag')?.textContent?.trim()).toBe('Thing');
        expect(namedBy(root, control)).toBe(true);
    });

    it.each([
        ['TextInput', TextInput, {}],
        ['NumberInput', NumberInput, {}],
        ['SelectInput', SelectInput, { options: [] }]
    ])('%s renders no segment with hideLabel', (_name, component, props) => {
        const root = mountOne(component, { ...props, hideLabel: true });
        expect(root.querySelector('.field__tag, [data-field-box]')).toBeNull();
        expect(root.textContent).toContain('Thing');
    });

    it('keeps a multi-line text field label above', () => {
        const root = mountOne(TextInput, { multiline: true });
        expect(root.querySelector('[data-field-box]')).toBeNull();
        expect(root.querySelector('label.field__label')?.textContent?.trim()).toBe('Thing');
    });

    it.each([
        ['TextInput', TextInput, 'input', {}],
        ['multi-line TextInput', TextInput, 'textarea', { multiline: true }],
        ['NumberInput', NumberInput, 'input', {}],
        ['SelectInput', SelectInput, 'button', { options: [] }],
        ['RefInput', RefInput, 'select', { options: [] }]
    ])(
        '%s writes "optional" under the field and describes the control with it',
        (_name, component, selector, props) => {
            const root = mountOne(component, { ...props, optional: true });
            const optional = root.querySelector('.field__optional') as HTMLElement;
            expect(optional.textContent).toBe('optional');
            expect(root.querySelector(selector)?.getAttribute('aria-describedby')).toBe(optional.id);
            expect(root.querySelector('.field__tag, .field__label')?.textContent).not.toContain('optional');
        }
    );

    it('draws the "Other…" input of a ref field on its own row, outside the field box', () => {
        const root = mountOne(RefInput, { value: 'custom', options: ['a'] });
        const other = root.querySelector('[data-field-other]') ?? root.querySelector('.ref-select__input');
        expect(other).not.toBeNull();
        expect(root.querySelector('[data-field-box]')?.contains(other)).toBe(false);
    });
});

describe('inline label tooltip and ref field row', () => {
    it('sets the tag tooltip only when the label is cut off', async () => {
        const root = mountOne(TextInput, { label: 'A very long label' });
        const text = root.querySelector('.field__tag span') as HTMLElement;
        const tag = root.querySelector('.field__tag') as HTMLElement;
        const sizes = { scrollWidth: 120, clientWidth: 80 };
        Object.defineProperty(text, 'scrollWidth', { get: () => sizes.scrollWidth });
        Object.defineProperty(text, 'clientWidth', { get: () => sizes.clientWidth });
        tag.dispatchEvent(new Event('pointerenter'));
        await nextTick();
        // cut off: the tooltip directive holds the full text
        expect((tag as unknown as { _tooltip?: { text: string } })._tooltip?.text).toBe('A very long label');
        sizes.scrollWidth = 80;
        tag.dispatchEvent(new Event('pointerenter'));
        await nextTick();
        expect((tag as unknown as { _tooltip?: { text: string } })._tooltip?.text ?? '').toBe('');
    });

    it('keeps the empty "Other…" host from taking space until it is used', () => {
        const root = mountOne(RefInput, { value: 'a', options: ['a'] });
        const host = root.querySelector('.field > div:not([data-field-box])') as HTMLElement;
        expect(host.children.length).toBe(0);
        expect(host.classList.contains('empty:hidden')).toBe(true);
    });
});
