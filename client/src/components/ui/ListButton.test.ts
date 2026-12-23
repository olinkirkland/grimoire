import { describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import ListButton from './ListButton.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

function mountButton(props: Record<string, unknown> = {}) {
    const { root, unmount } = mountComponent(() => h(ListButton, props, () => 'Hello'));
    return { button: root.firstElementChild as HTMLButtonElement, unmount };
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

    it('applies state and flat classes', () => {
        const { button, unmount } = mountButton({ state: 'plus', flat: true });
        expect(button.classList.contains('list-button--plus')).toBe(true);
        expect(button.classList.contains('list-button--flat')).toBe(true);
        unmount();
        const plain = mountButton();
        expect(plain.button.className).not.toContain('--');
    });

    it('passes attributes through', () => {
        const { button } = mountButton({ 'data-add-block': 'x', 'aria-label': 'Name' });
        expect(button.getAttribute('data-add-block')).toBe('x');
        expect(button.getAttribute('aria-label')).toBe('Name');
    });
});
