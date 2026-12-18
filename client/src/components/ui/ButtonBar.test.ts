import { describe, expect, it } from 'vitest';
import { createApp, h } from 'vue';
import ButtonBar from './ButtonBar.vue';

function mountBar(props: { fullWidth?: boolean } = {}) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(ButtonBar, props, () => [h('button', 'A'), h('button', 'B')]) });
    app.mount(root);
    return { bar: root.firstElementChild as HTMLElement, unmount: () => app.unmount() };
}

describe('ButtonBar', () => {
    it('renders its buttons side by side', () => {
        const { bar, unmount } = mountBar();
        expect(bar.querySelectorAll('button')).toHaveLength(2);
        expect(bar.classList.contains('full-width')).toBe(false);
        unmount();
    });

    it('can be full width', () => {
        const { bar, unmount } = mountBar({ fullWidth: true });
        expect(bar.classList.contains('full-width')).toBe(true);
        unmount();
    });
});
