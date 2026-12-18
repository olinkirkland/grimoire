import { describe, expect, it } from 'vitest';
import { createApp, h } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { createI18n } from 'vue-i18n';
import { blockTypes } from '@/blocks/registry';
import BlockPalette from './BlockPalette.vue';

describe('BlockPalette', () => {
    it('shows a skeleton preview for every block type', () => {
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
        const app = createApp({ render: () => h(BlockPalette) });
        app.use(pinia).use(i18n).mount(root);
        for (const { type } of blockTypes) {
            const button = root.querySelector(`[data-add-block="${type}"]`);
            expect(button, type).not.toBeNull();
            expect(button?.querySelector(`[data-skeleton="${type}"]`), type).not.toBeNull();
        }
        app.unmount();
    });
});
