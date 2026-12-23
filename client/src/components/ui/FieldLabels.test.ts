import { mountComponent } from '@/utils/mount-component-test-helper';
import { describe, expect, it } from 'vitest';
import { h } from 'vue';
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
