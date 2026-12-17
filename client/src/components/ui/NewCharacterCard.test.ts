import i18n from '@/i18n/locale';
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import NewCharacterCard from './NewCharacterCard.vue';

async function mount(props: Record<string, unknown>) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(NewCharacterCard, props) });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    return { root, app };
}

describe('NewCharacterCard', () => {
    it('emits create and names the world when given one', async () => {
        let created = 0;
        const { root, app } = await mount({
            worldName: 'Blighted Realm',
            onCreate: () => created++
        });

        expect(root.textContent).toContain('Inscribe a new adventurer in Blighted Realm');
        root.querySelector('button')?.click();
        expect(created).toBe(1);
        app.unmount();
    });

    it('falls back to a generic invitation', async () => {
        const { root, app } = await mount({});
        expect(root.querySelector('.invitation')?.textContent?.trim()).toBe('Inscribe a new adventurer');
        app.unmount();
    });
});
