import i18n from '@/i18n/locale';
import { router } from '@/router';
import { useDebugStore } from '@/store/debug-store';
import { createPinia, type Pinia } from 'pinia';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick, type App } from 'vue';
import JsonInspector from './JsonInspector.vue';

let app: App | undefined;
let pinia: Pinia;

async function mount() {
    const root = document.createElement('div');
    document.body.append(root);
    app = createApp(JsonInspector);
    pinia = createPinia();
    app.use(pinia).use(i18n).use(router);
    app.mount(root);
    await nextTick();
    return root;
}

const press = (init: KeyboardEventInit, target: EventTarget = document.body) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));
const tilde = { key: '~', code: 'Backquote' };
const dialog = () => document.querySelector('[role="dialog"]');

afterEach(() => {
    vi.restoreAllMocks();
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

    it('in debug mode, offers Reset IndexedDB, which asks first and then resets', async () => {
        await mount();
        const debug = useDebugStore(pinia);
        const reset = vi.spyOn(debug, 'resetDatabase').mockResolvedValue();
        press(tilde);
        await nextTick();
        const button = document.querySelector<HTMLButtonElement>('[data-action="reset-db"]');
        expect(button?.textContent?.trim()).toBe('Reset IndexedDB');

        button?.click();
        await nextTick();
        expect(document.querySelector('[data-modal="reset-db"]')).not.toBeNull();
        document.querySelector<HTMLButtonElement>('[data-action="cancel-reset-db"]')?.click();
        await nextTick();
        expect(document.querySelector('[data-modal="reset-db"]')).toBeNull();
        expect(reset).not.toHaveBeenCalled();

        button?.click();
        await nextTick();
        document.querySelector<HTMLButtonElement>('[data-action="confirm-reset-db"]')?.click();
        await nextTick();
        expect(reset).toHaveBeenCalledOnce();
    });

    it('says so when the reset fails', async () => {
        await mount();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(useDebugStore(pinia), 'resetDatabase').mockRejectedValue(new Error('blocked'));
        press(tilde);
        await nextTick();
        document.querySelector<HTMLButtonElement>('[data-action="reset-db"]')?.click();
        await nextTick();
        document.querySelector<HTMLButtonElement>('[data-action="confirm-reset-db"]')?.click();
        await vi.waitFor(() =>
            expect(document.querySelector('[role="status"]')?.textContent).toContain("Couldn't delete the database.")
        );
    });

    it('has no reset button outside debug mode', async () => {
        await mount();
        useDebugStore(pinia).enabled = false;
        press(tilde);
        await nextTick();
        expect(document.querySelector('[data-action="reset-db"]')).toBeNull();
    });
});
