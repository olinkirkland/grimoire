import i18n from '@/i18n/locale';
import { createPinia } from 'pinia';
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type Component } from 'vue';
import InputGroup from '@/components/ui/InputGroup.vue';
import NumberInput from '@/components/ui/NumberInput.vue';
import StringListInput from '@/components/ui/StringListInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { NO_AUTOFILL } from './no-autofill';

async function mount(component: Component, props: Record<string, unknown>) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(component, props) });
    app.use(i18n).use(createPinia());
    app.mount(root);
    await nextTick();
    return { root, app };
}

function expectQuiet(element: Element | null) {
    expect(element).not.toBeNull();
    expect(element?.getAttribute('autocomplete')).toBe(NO_AUTOFILL.autocomplete);
    expect(element?.getAttribute('autocomplete')).not.toBe('off');
    expect(element?.getAttribute('data-1p-ignore')).not.toBeNull();
    expect(element?.getAttribute('data-lpignore')).toBe('true');
    expect(element?.getAttribute('data-form-type')).toBe('other');
    expect(element?.getAttribute('data-bwignore')).not.toBeNull();
    expect(element?.getAttribute('data-np-skip')).not.toBeNull();
}

describe('shared text inputs', () => {
    it('InputGroup turns browser and password-manager autofill off', async () => {
        const { root, app } = await mount(InputGroup, { modelValue: '', placeholder: 'Name' });
        expectQuiet(root.querySelector('input'));
        app.unmount();
    });

    it('designer TextInput (single and multi line) keeps data-field and turns autofill off', async () => {
        for (const multiline of [false, true]) {
            const { root, app } = await mount(TextInput, { label: 'Name', value: '', name: 'name', multiline });
            const field = root.querySelector('[data-field="name"]');
            expectQuiet(field);
            expect(field?.id).not.toMatch(/name/i);
            app.unmount();
        }
    });

    it('NumberInput and StringListInput turn autofill off too', async () => {
        const number = await mount(NumberInput, { label: 'Count', value: 1, name: 'count' });
        expectQuiet(number.root.querySelector('input'));
        number.app.unmount();
        const list = await mount(StringListInput, { label: 'Tags', value: ['a'], name: 'tags' });
        expectQuiet(list.root.querySelector('input'));
        list.app.unmount();
    });
});
