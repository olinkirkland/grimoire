import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import ButtonBar from './ButtonBar.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

function mountBar(props: { fullWidth?: boolean } = {}) {
    const { root } = mountComponent(() => h(ButtonBar, props, () => [h('button', 'A'), h('button', 'B')]));
    return { bar: root.firstElementChild as HTMLElement };
}

describe('ButtonBar', () => {
    it('renders its buttons side by side', () => {
        const { bar } = mountBar();
        expect(bar.querySelectorAll('button')).toHaveLength(2);
        expect(bar.classList.contains('full-width')).toBe(false);
    });

    it('can be full width', () => {
        const { bar } = mountBar({ fullWidth: true });
        expect(bar.classList.contains('full-width')).toBe(true);
    });
});
