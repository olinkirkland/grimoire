import { describe, expect, it, vi } from 'vitest';
import { createApp, h } from 'vue';
import ListButton from './ListButton.vue';

function mountButton(props: Record<string, unknown> = {}) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(ListButton, props, () => 'Hello') });
    app.mount(root);
    return { button: root.firstElementChild as HTMLButtonElement, unmount: () => app.unmount() };
}

describe('ListButton', () => {
    it('renders its slot in a button', () => {
        const { button, unmount } = mountButton();
        expect(button.tagName).toBe('BUTTON');
        expect(button.type).toBe('button');
        expect(button.textContent).toBe('Hello');
        unmount();
    });

    it('emits click', () => {
        const onClick = vi.fn();
        const { button, unmount } = mountButton({ onClick });
        button.click();
        expect(onClick).toHaveBeenCalledTimes(1);
        unmount();
    });

    it('applies state and flat classes', () => {
        const { button, unmount } = mountButton({ state: 'plus', flat: true });
        expect(button.classList.contains('list-button--plus')).toBe(true);
        expect(button.classList.contains('list-button--flat')).toBe(true);
        unmount();
        const plain = mountButton();
        expect(plain.button.className).not.toContain('--');
        plain.unmount();
    });

    it('passes attributes through', () => {
        const { button, unmount } = mountButton({ 'data-add-block': 'x', 'aria-label': 'Name' });
        expect(button.getAttribute('data-add-block')).toBe('x');
        expect(button.getAttribute('aria-label')).toBe('Name');
        unmount();
    });
});
