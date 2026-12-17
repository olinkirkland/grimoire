import i18n from '@/i18n/locale';
import { router } from '@/router';
import { parseWorld, type World } from '@/schema';
import { creationPages } from '@/utils/creation-pages';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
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

async function mountRail(entries: CreationEntry[], labels: (string | undefined)[]) {
    const root = document.createElement('div');
    const app = createApp({
        render: () => h(CreationRail, { entries, current: 0, missing: [], labels })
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

describe('pickedPathName', () => {
    it('names the picked path on the step that offers paths, only there', () => {
        const entries = creationPages(world, fields);
        const names = entries.map((entry) => pickedPathName(entry, world, fields));
        expect(names.filter(Boolean)).toEqual(['Wizard']);
        expect(entries[names.indexOf('Wizard')]?.id).toBe('path');
        expect(entries.map((entry) => pickedPathName(entry, world, {})).filter(Boolean)).toEqual([]);
    });
});
