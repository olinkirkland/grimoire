import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import TextInput from './TextInput.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

function mountInput(props: Record<string, unknown>, slots = {}) {
    const value = ref<string | undefined>('Ash');
    const onBlur = vi.fn();
    const { root } = mountComponent(() =>
        h(
            TextInput,
            { label: 'Name', value: value.value, onUpdate: (text?: string) => (value.value = text), onBlur, ...props },
            slots
        )
    );
    const input = root.querySelector('input') as HTMLInputElement;
    return { root, input, value, onBlur, clear: () => root.querySelector<HTMLElement>('[data-action="clear"]') };
}

describe('TextInput as an answer', () => {
    it('shows a clear button only while focused with text, and keeps the focus after clearing', async () => {
        const { input, value, clear } = mountInput({ answer: true });
        expect(clear()).toBeNull();
        input.focus();
        await nextTick();
        clear()?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        input.blur();
        await nextTick();
        expect(value.value).toBe('');
        expect(clear()).toBeNull();
        await vi.waitFor(() => expect(document.activeElement).toBe(input));
    });

    it('hides the clear button once the focus is gone', async () => {
        const { input, clear } = mountInput({ answer: true });
        input.focus();
        await nextTick();
        expect(clear()).not.toBeNull();
        input.blur();
        await vi.waitFor(() => expect(clear()).toBeNull());
    });

    it('finishes typing on Enter, which a designer field does not', () => {
        const press = (input: HTMLInputElement) => {
            input.focus();
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        };
        const answer = mountInput({ answer: true });
        press(answer.input);
        expect(answer.onBlur).toHaveBeenCalledOnce();
        const plain = mountInput({});
        press(plain.input);
        expect(plain.onBlur).not.toHaveBeenCalled();
        expect(plain.clear()).toBeNull();
    });

    it('puts appended buttons inside the box, after the control', () => {
        const { root } = mountInput({}, { append: () => h('button', { id: 'extra' }) });
        const append = root.querySelector('[data-field-box] > [data-field-append]');
        expect(append?.querySelector('#extra')).not.toBeNull();
        expect(append?.previousElementSibling?.querySelector('input')).not.toBeNull();
    });

    it('draws no label segment for an empty label', () => {
        const { root } = mountInput({ label: '' });
        expect(root.querySelector('[data-field-box] input')).not.toBeNull();
        expect(root.querySelector('.field__tag')).toBeNull();
    });
});
