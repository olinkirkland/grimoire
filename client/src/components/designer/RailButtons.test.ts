import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { createI18n } from 'vue-i18n';
import ListEditor from '@/components/ui/ListEditor.vue';
import ItemActions from './ItemActions.vue';
import StepProperties from './StepProperties.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

function mount(render: () => ReturnType<typeof h>) {
    const i18n = createI18n({
        legacy: false,
        locale: 'en',
        missingWarn: false,
        fallbackWarn: false,
        messages: { en: {} }
    });
    return mountComponent(render, { pinia: true, i18n });
}

describe('lone rail buttons', () => {
    it('spans the rail for Remove step', () => {
        const { root } = mount(() => h(StepProperties, { index: 0 }));
        expect(root.querySelector('[data-action="remove-step"]')?.classList.contains('full-width')).toBe(true);
    });

    it('spans the rail for the list Add button', () => {
        const { root } = mount(() => h(ListEditor, { label: 'L', items: [], create: () => '' }));
        expect(root.querySelector('[data-action="list-add"]')?.classList.contains('full-width')).toBe(true);
    });

    it('spans the rail for a lone labeled Delete', () => {
        const props = { name: 'block', labeled: true, removeLabel: 'X', removeTitle: 'T', removeBody: 'B' };
        const lone = mount(() => h(ItemActions, props));
        expect(lone.root.querySelector('[data-action="remove-block"]')?.classList.contains('full-width')).toBe(true);
    });
});
