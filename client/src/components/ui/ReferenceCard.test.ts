import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import ReferenceCard from './ReferenceCard.vue';
import { mountComponent } from '@/utils/mount-component-test-helper';

async function mount(props: Record<string, unknown>) {
    const { root } = mountComponent(() => h(ReferenceCard, props, () => h('p', 'Choose a path below.')));
    await nextTick();
    return { root };
}

describe('ReferenceCard', () => {
    it('opens with its label as a ribbon before its content, in the surface color by default', async () => {
        const { root } = await mount({ label: 'Guide' });
        const body = root.querySelector('.reference-card__body');
        expect(body?.firstElementChild?.tagName).toBe('H5');
        expect(body?.firstElementChild?.textContent?.trim()).toBe('Guide');
        expect(body?.firstElementChild?.classList.contains('reference-card__ribbon--surface')).toBe(true);
        expect(body?.querySelector('p')?.textContent).toBe('Choose a path below.');
        expect(root.querySelector('.fa-book-open')).toBeNull();
    });

    it('has no ribbon without a label', async () => {
        const { root } = await mount({});
        expect(root.querySelector('h5')).toBeNull();
        expect(root.querySelector('p')?.textContent).toBe('Choose a path below.');
    });

    it('colors the ribbon in the given family', async () => {
        const { root } = await mount({ label: 'Advice', color: 'secondary' });
        expect(root.querySelector('h5')?.classList.contains('reference-card__ribbon--secondary')).toBe(true);
    });
});
