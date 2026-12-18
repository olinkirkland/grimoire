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
    it('opens with its label as a ribbon before its content, in the surface colour by default', async () => {
        const { root, app } = await mount({ label: 'Guide' });
        const body = root.querySelector('.reference-card__body');
        expect(body?.firstElementChild?.tagName).toBe('H5');
        expect(body?.firstElementChild?.textContent?.trim()).toBe('Guide');
        expect(body?.firstElementChild?.classList.contains('reference-card__ribbon--surface')).toBe(true);
        expect(body?.querySelector('p')?.textContent).toBe('Choose a path below.');
        expect(root.querySelector('.fa-book-open')).toBeNull();
        app.unmount();
    });

    it('has no ribbon without a label', async () => {
        const { root, app } = await mount({});
        expect(root.querySelector('h5')).toBeNull();
        expect(root.querySelector('p')?.textContent).toBe('Choose a path below.');
        app.unmount();
    });

    it('colours the ribbon in the given family', async () => {
        const { root, app } = await mount({ label: 'Advice', color: 'secondary' });
        expect(root.querySelector('h5')?.classList.contains('reference-card__ribbon--secondary')).toBe(true);
        app.unmount();
    });
});
