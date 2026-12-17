import i18n from '@/i18n/locale';
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import CrucibleCard from './CrucibleCard.vue';

describe('CrucibleCard', () => {
    it('shows the title from props and emits a rolled item', async () => {
        const rolled: string[] = [];
        const root = document.createElement('div');
        const app = createApp({
            render: () =>
                h(CrucibleCard, {
                    title: 'Heritage',
                    items: ['ashen'],
                    'onUpdate:modelValue': (value: string) => rolled.push(value)
                })
        });
        app.use(i18n);
        app.mount(root);
        await nextTick();

        expect(root.querySelector('header')?.textContent?.trim()).toBe('Heritage Crucible');
        root.querySelector('button')?.click();
        expect(rolled).toEqual(['ashen']);
        app.unmount();
    });
});
