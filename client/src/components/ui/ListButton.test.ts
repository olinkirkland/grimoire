import { describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import ListButton from './ListButton.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

function mountButton(props: Record<string, unknown> = {}) {
    const { root } = mountComponent(() => h(ListButton, props, () => 'Hello'));
    return { button: root.firstElementChild as HTMLButtonElement };
}

describe('ListButton', () => {
    it('renders its slot in a button', () => {
        const { button } = mountButton();
        expect(button.tagName).toBe('BUTTON');
        expect(button.type).toBe('button');
        expect(button.textContent).toBe('Hello');
    });

    it('emits click', () => {
        const onClick = vi.fn();
        const { button } = mountButton({ onClick });
        button.click();
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('passes attributes through', () => {
        const { button } = mountButton({ 'data-add-block': 'x', 'aria-label': 'Name' });
        expect(button.getAttribute('data-add-block')).toBe('x');
        expect(button.getAttribute('aria-label')).toBe('Name');
    });
});
