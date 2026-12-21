import { describe, expect, it } from 'vitest';
import { createApp, h } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { createI18n } from 'vue-i18n';
import ListEditor from '@/components/ui/ListEditor.vue';
import ItemActions from './ItemActions.vue';
import StepProperties from './StepProperties.vue';

function mount(render: () => ReturnType<typeof h>) {
    const pinia = createPinia();
    setActivePinia(pinia);
    const i18n = createI18n({
        legacy: false,
        locale: 'en',
        missingWarn: false,
        fallbackWarn: false,
        messages: { en: {} }
    });
    const root = document.createElement('div');
    const app = createApp({ render });
    app.use(pinia).use(i18n).mount(root);
    return { root, unmount: () => app.unmount() };
}

describe('lone rail buttons', () => {
    it('spans the rail for Remove step', () => {
        const { root, unmount } = mount(() => h(StepProperties, { index: 0 }));
        expect(root.querySelector('[data-action="remove-step"]')?.classList.contains('full-width')).toBe(true);
        unmount();
    });

    it('spans the rail for the list Add button', () => {
        const { root, unmount } = mount(() => h(ListEditor, { label: 'L', items: [], create: () => '' }));
        expect(root.querySelector('[data-action="list-add"]')?.classList.contains('full-width')).toBe(true);
        unmount();
    });

    it('spans the rail for a lone labelled Delete, but not when it shares a row', () => {
        const props = { name: 'block', labelled: true, removeLabel: 'X', removeTitle: 'T', removeBody: 'B' };
        const lone = mount(() => h(ItemActions, { ...props, movable: false }));
        expect(lone.root.querySelector('[data-action="remove-block"]')?.classList.contains('full-width')).toBe(true);
        lone.unmount();
        const shared = mount(() => h(ItemActions, { ...props, movable: true }));
        expect(shared.root.querySelector('[data-action="remove-block"]')?.classList.contains('full-width')).toBe(false);
        shared.unmount();
    });
});
