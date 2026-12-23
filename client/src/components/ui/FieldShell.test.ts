import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import FieldShell from './FieldShell.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

function mountField(props: { label: string; optional?: boolean; hint?: string }) {
    const { root, unmount } = mountComponent(() => h(FieldShell, props, () => h('input')));
    return { el: root.firstElementChild as HTMLElement, unmount };
}

describe('FieldShell', () => {
    it('shows its label and the optional marker as small text', () => {
        const { el } = mountField({ label: 'Badge', optional: true });
        const smalls = Array.from(el.querySelectorAll('.field__label small')).map((small) => small.textContent);
        expect(smalls).toEqual(['Badge', 'optional']);
        expect(el.querySelector('.field__optional')?.tagName).toBe('SMALL');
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
