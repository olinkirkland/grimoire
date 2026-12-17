import i18n from '@/i18n/locale';
import { describe, expect, it } from 'vitest';
import { createApp, nextTick } from 'vue';
import TheHomePage from './TheHomePage.vue';

describe('TheHomePage', () => {
    it('mounts and shows the app title', async () => {
        const root = document.createElement('div');
        const app = createApp(TheHomePage);
        app.use(i18n);
        app.mount(root);
        await nextTick();

        expect(root.querySelector('h1')?.textContent).toBe('Grimoire');
        app.unmount();
    });
});
