import i18n from '@/i18n/locale';
import { describe, expect, it } from 'vitest';
import { createApp, h } from 'vue';
import FieldShell from './FieldShell.vue';

function mountField(props: { label: string; optional?: boolean; hint?: string }) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(FieldShell, props, () => h('input')) });
    app.use(i18n);
    app.mount(root);
    return { el: root.firstElementChild as HTMLElement, unmount: () => app.unmount() };
}

describe('FieldShell', () => {
    it('shows its label and the optional marker as small text', () => {
        const { el, unmount } = mountField({ label: 'Badge', optional: true });
        const smalls = Array.from(el.querySelectorAll('.field__label small')).map((small) => small.textContent);
        expect(smalls).toEqual(['Badge', 'optional']);
        expect(el.querySelector('.field__optional')?.tagName).toBe('SMALL');
        unmount();
    });

    it('puts a hint in a panel with an info icon, and shows no panel without one', () => {
        const { el, unmount } = mountField({ label: 'Bind', hint: 'Where the answer is stored.' });
        const panel = el.querySelector('.field__hint');
        expect(panel?.querySelector('i.fa-info-circle')).not.toBeNull();
        expect(panel?.textContent).toContain('Where the answer is stored.');
        unmount();
        const bare = mountField({ label: 'Name' });
        expect(bare.el.querySelector('.field__hint')).toBeNull();
        bare.unmount();
    });
});
