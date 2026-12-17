import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Real English strings, through vue-i18n's global composer (the app's `t` needs a component instance)
vi.mock('@/i18n/locale', async (importOriginal) => {
    const original = await importOriginal<typeof import('@/i18n/locale')>();
    const global = original.default.global;
    return {
        ...original,
        t: (key: string, data?: Record<string, unknown>) =>
            global.t(key, data ?? {}).replaceAll(/<br\s*\/?>/g, '<span class="br"></span>')
    };
});

const routeState = vi.hoisted(() => ({ params: {} as Record<string, string>, query: {} as Record<string, string> }));
const routerMock = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock('vue-router', () => ({ useRoute: () => routeState }));
vi.mock('@/router', () => ({
    PageName: { LOST: 'lost-page', ADVENTURER: 'adventurer-page', SHEET: 'sheet-page' },
    router: routerMock,
    BASE_URL: '/grimoire/'
}));
vi.mock('@/tracker', () => ({ trackEvent: vi.fn() }));

import type Adventurer from '@/adventurer';
import Button from '@/components/ui/Button.vue';
import { loadAdventurer } from '@/schema';
import { useAdventurersStore } from '@/store/adventurers-store';
import { createPinia, getActivePinia, setActivePinia } from 'pinia';
import { createApp, nextTick } from 'vue';
import TheSheetPage from './TheSheetPage.vue';

const fixtures = import.meta.glob<{ default: unknown }>('../../../test/fixtures/sheet/*.json', { eager: true });

function loadFixture(name: string): Adventurer {
    const result = loadAdventurer(fixtures[`../../../test/fixtures/sheet/${name}.json`]?.default);
    if (!result.ok) throw new Error(`${name}: ${result.error}`);
    return result.adventurer;
}

async function mountPage() {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp(TheSheetPage);
    const pinia = getActivePinia();
    if (pinia) app.use(pinia);
    app.component('Button', Button);
    app.mount(root);
    for (let i = 0; i < 3; i++) await nextTick();
    return { root, unmount: () => app.unmount() };
}

describe('TheSheetPage', () => {
    let print: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        print = vi.fn();
        vi.stubGlobal('print', print);
        window.print = print as unknown as typeof window.print;
        routerMock.push.mockClear();
        routerMock.replace.mockClear();
        routeState.query = {};
    });

    afterEach(() => {
        document.body.innerHTML = '';
    });

    function storeWith(name: string) {
        const pinia = createPinia();
        setActivePinia(pinia);
        const adventurer = loadFixture(name);
        useAdventurersStore().addAdventurer(adventurer);
        routeState.params = { id: adventurer.id };
        return adventurer;
    }

    it('renders the sheet for a stored adventurer', async () => {
        const adventurer = storeWith('wizard');
        const { root, unmount } = await mountPage();
        expect(root.querySelector('.character-sheet')).not.toBeNull();
        expect(root.textContent).toContain(adventurer.name);
        unmount();
    });

    it('shows only the sheet: no toolbar, back or print buttons', async () => {
        storeWith('fighter');
        const { root, unmount } = await mountPage();
        expect(root.querySelector('button')).toBeNull();
        expect(root.querySelector('.sheet-page__toolbar')).toBeNull();
        unmount();
    });

    it('opens the print dialog once fonts have loaded', async () => {
        vi.useFakeTimers();
        storeWith('fighter');
        const { unmount } = await mountPage();
        await vi.advanceTimersByTimeAsync(500);
        expect(print).toHaveBeenCalledTimes(1);
        unmount();
        vi.useRealTimers();
    });

    it('does not print an adventurer without a path', async () => {
        vi.useFakeTimers();
        const adventurer = storeWith('fighter');
        adventurer.path = '';
        const { unmount } = await mountPage();
        await vi.advanceTimersByTimeAsync(500);
        expect(print).not.toHaveBeenCalled();
        unmount();
        vi.useRealTimers();
    });

    it('sends an unknown id to the not-found page', async () => {
        setActivePinia(createPinia());
        routeState.params = { id: 'nope' };
        const { root, unmount } = await mountPage();
        expect(root.querySelector('.character-sheet')).toBeNull();
        expect(routerMock.replace).toHaveBeenCalledWith({ name: 'lost-page' });
        unmount();
    });
});
