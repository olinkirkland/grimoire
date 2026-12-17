import i18n from '@/i18n/locale';
import { router } from '@/router';
import { createPinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp, nextTick } from 'vue';
import TheHomePage from './TheHomePage.vue';

describe('TheHomePage', () => {
    beforeEach(() => localStorage.clear());

    it('mounts and shows the app title and a way into the creation flow', async () => {
        const root = document.createElement('div');
        const app = createApp(TheHomePage);
        app.use(i18n);
        app.use(createPinia());
        app.use(router);
        app.mount(root);
        await nextTick();

        expect(root.querySelector('h1')?.textContent).toBe('Grimoire');
        expect(root.textContent).toContain('Create a character');
        app.unmount();
    });
});
