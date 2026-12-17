import i18n from '@/i18n/locale';
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import ReferenceCard from './ReferenceCard.vue';

async function mount(props: Record<string, unknown>) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(ReferenceCard, props, () => h('p', 'Choose a path below.')) });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    return { root, app };
}

describe('ReferenceCard', () => {
    it('opens with a Guide ribbon before its content, with no page number or book icon', async () => {
        const { root, app } = await mount({});
        const body = root.querySelector('.reference-card__body');
        expect(body?.firstElementChild?.tagName).toBe('H5');
        expect(body?.firstElementChild?.textContent).toBe('Guide');
        expect(body?.querySelector('p')?.textContent).toBe('Choose a path below.');
        expect(root.querySelector('.fa-book-open')).toBeNull();
        app.unmount();
    });

    it('uses a given label on the ribbon instead', async () => {
        const { root, app } = await mount({ label: 'Advice' });
        expect(root.querySelector('h5')?.textContent).toBe('Advice');
        app.unmount();
    });
});
