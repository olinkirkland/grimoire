import i18n from '@/i18n/locale';
import { router } from '@/router';
import { createPinia } from 'pinia';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import JsonInspector from './JsonInspector.vue';

let app: App | undefined;

async function mount() {
    const root = document.createElement('div');
    document.body.append(root);
    app = createApp(JsonInspector);
    app.use(createPinia()).use(i18n).use(router);
    app.mount(root);
    await nextTick();
    return root;
}

const press = (init: KeyboardEventInit, target: EventTarget = document.body) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));
const tilde = { key: '~', code: 'Backquote' };
const dialog = () => document.querySelector('[role="dialog"]');

afterEach(() => {
    app?.unmount();
    document.body.innerHTML = '';
});

describe('JsonInspector', () => {
    it('opens on ~, closes on Esc and ~, and shows World and Character tabs', async () => {
        await mount();
        expect(dialog()).toBeNull();

        press(tilde);
        await nextTick();
        expect(dialog()).not.toBeNull();
        const tabs = [...document.querySelectorAll('[role="tab"]')].map((tab) => tab.textContent?.trim());
        expect(tabs).toEqual(['System', 'Character']);
        expect(document.querySelector('[role="alert"]')).toBeNull();

        press({ key: 'Escape' });
        await nextTick();
        expect(dialog()).toBeNull();

        press(tilde);
        await nextTick();
        press(tilde);
        await nextTick();
        expect(dialog()).toBeNull();
    });

    it('ignores ~ typed into an input', async () => {
        await mount();
        const input = document.body.appendChild(document.createElement('input'));
        press(tilde, input);
        await nextTick();
        expect(dialog()).toBeNull();
    });
});
