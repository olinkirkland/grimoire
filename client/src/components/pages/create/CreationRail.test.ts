import i18n from '@/i18n/locale';
import { router } from '@/router';
import { parseWorld, type World } from '@/schema';
import { creationPages } from '@/utils/creation-pages';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import { pickedPathName, type CreationEntry } from './creation-entries';
import CreationRail from './CreationRail.vue';

function loadWorld(): World {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.value;
}

const world = loadWorld();
// A wizard with the core talent and one more talent that has a page of its own
const fields = { path: 'wizard', 'talents.chosen': ['spellcraft', 'alchemist'] };

async function mountRail(entries: CreationEntry[], labels: (string | undefined)[], current = ref(0)) {
    const root = document.createElement('div');
    const app = createApp({
        render: () => h(CreationRail, { entries, current: current.value, missing: [], labels })
    });
    app.use(i18n);
    app.use(router);
    app.mount(root);
    await nextTick();
    return { root, app };
}

describe('CreationRail', () => {
    it('adds a tab for each chosen talent page, marked core or plain', async () => {
        const entries = creationPages(world, fields);
        const { root, app } = await mountRail(entries, []);

        const tabs = Array.from(root.querySelectorAll('a'));
        expect(tabs).toHaveLength(entries.length);
        const talentTabs = tabs.filter((tab) => tab.dataset.kind === 'talent');
        expect(talentTabs.map((tab) => tab.textContent?.trim())).toEqual(['Spellcraft', 'Alchemist']);
        expect(talentTabs.map((tab) => tab.querySelector('svg')?.querySelectorAll('path').length)).toEqual([2, 1]);
        expect(talentTabs[0]?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
        expect(tabs[0]?.getAttribute('aria-current')).toBe('step');
        app.unmount();
    });

    it('shows a given label in place of the step label', async () => {
        const entries = creationPages(world, fields);
        const labels = entries.map((entry) => (entry.id === 'path' ? 'Path of the Wizard' : undefined));
        const { root, app } = await mountRail(entries, labels);
        const texts = Array.from(root.querySelectorAll('a')).map((tab) => tab.textContent?.trim());
        expect(texts).toContain('Path of the Wizard');
        expect(texts).not.toContain('Path');
        app.unmount();
    });
});

describe('CreationRail scrolling', () => {
    it('scrolls the row (never the page) to centre the current tab, on load and on change', async () => {
        const scrollTo = vi.fn();
        Element.prototype.scrollTo = scrollTo;
        // A 100px-wide row; every tab 80px wide, laid out side by side
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
            const tabs = Array.from(this.closest('nav')?.querySelectorAll('a') ?? []);
            const index = tabs.indexOf(this as HTMLAnchorElement);
            const left = index < 0 ? 0 : index * 80;
            const width = index < 0 ? 100 : 80;
            return { left, width, right: left + width, top: 0, bottom: 40, height: 40, x: left, y: 0 } as DOMRect;
        });
        const entries = creationPages(world, fields);
        const current = ref(3);
        const { root, app } = await mountRail(entries, [], current);

        expect(root.querySelector('[aria-current="step"]')?.textContent?.trim()).toBe('Path');
        // Tab 3 starts at 240px; centred in a 100px row: 240 + 40 - 50
        expect(scrollTo).toHaveBeenLastCalledWith({ left: 230, behavior: 'auto' });

        current.value = 5;
        await nextTick();
        await nextTick();
        expect(scrollTo).toHaveBeenLastCalledWith({ left: 390, behavior: 'smooth' });
        expect(scrollTo.mock.contexts.every((context) => (context as Element).tagName === 'NAV')).toBe(true);

        app.unmount();
        vi.restoreAllMocks();
    });
});

describe('pickedPathName', () => {
    it('names the picked path on the step that offers paths, only there', () => {
        const entries = creationPages(world, fields);
        const names = entries.map((entry) => pickedPathName(entry, world, fields));
        expect(names.filter(Boolean)).toEqual(['Wizard']);
        expect(entries[names.indexOf('Wizard')]?.id).toBe('path');
        expect(entries.map((entry) => pickedPathName(entry, world, {})).filter(Boolean)).toEqual([]);
    });
});
