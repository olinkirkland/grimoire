import i18n from '@/i18n/locale';
import { router } from '@/router';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

const MINE = { ...testWorld, id: 'mine', name: 'My World' };
const HALF = {
    schemaVersion: 1,
    id: 'half',
    name: 'Half',
    tables: {},
    paths: [],
    talents: [],
    steps: [{ id: 'one', label: 'One', blocks: [{ type: 'text', body: 'Hello there' }, { type: 'text' }] }]
};

let unmount: () => void = () => {};

async function mountAt(path: string) {
    const root = document.createElement('div');
    document.body.appendChild(root);
    setActivePinia(createPinia());
    const app = createApp({ render: () => h(RouterView) });
    app.use(i18n);
    app.use(createPinia());
    app.use(router);
    app.mount(root);
    await router.push(path);
    await nextTick();
    unmount = () => {
        app.unmount();
        root.remove();
    };
    return root;
}

const find = (selector: string) => document.body.querySelector<HTMLElement>(selector);
const findAll = (selector: string) => Array.from(document.body.querySelectorAll<HTMLElement>(selector));
async function click(selector: string) {
    const element = find(selector);
    if (!element) throw new Error(`nothing matches ${selector}`);
    element.click();
    await nextTick();
}
const railLabels = () => findAll('[data-rail-step] .rail-item__label').map((label) => label.textContent);

describe('TheDesignerPage', () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem(WORLDS_KEY, JSON.stringify([MINE, HALF]));
    });
    afterEach(() => unmount());

    it('refuses the default world and an unknown one, with a link Home', async () => {
        await mountAt(`/designer/${DEFAULT_WORLD_ID}`);
        expect(find('[data-designer-blocked="read-only"]')).not.toBeNull();
        expect(find('[data-designer-bar]')).toBeNull();
        await router.push('/designer/nope');
        await nextTick();
        expect(find('[data-designer-blocked="missing"] a')?.getAttribute('href')).toBe('/grimoire/');
    });

    it('opens a world with its steps, frames blocks in Edit mode and shows a block in the drawer', async () => {
        await mountAt('/designer/mine');
        expect(find('[data-designer-name]')?.textContent).toBe('My World');
        expect(railLabels()).toEqual(testWorld.steps.map((step) => step.label));
        // jsdom has no media queries: the switch lives in SCSS, so neither side may carry a display utility
        // (an unlayered `flex` would beat `lg:hidden` and show both).
        for (const selector of ['[data-designer-narrow]', '[data-designer-workspace]']) {
            const classes = Array.from(find(selector)?.classList ?? []);
            expect(classes.filter((name) => /^(max-)?(lg:)?(flex|hidden|block|grid)$/.test(name))).toEqual([]);
        }
        expect(find('[data-mode="edit"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(find('[data-mode="test"]')?.getAttribute('aria-pressed')).toBe('false');
        const frames = findAll('[data-canvas-block]');
        expect(frames.length).toBe(testWorld.steps[0].blocks.length);
        expect(find('[data-drawer-hint]')).not.toBeNull();
        frames[0].click();
        await nextTick();
        expect(find('[data-block-type]')?.textContent?.trim()).toBe(testWorld.steps[0].blocks[0].type);
        expect(JSON.parse(find('[data-block-json]')?.textContent ?? '')).toEqual(testWorld.steps[0].blocks[0]);
    });

    it('opens a half-finished world, lists its problems and runs only its usable blocks in Test mode', async () => {
        await mountAt('/designer/half');
        expect(find('[data-action="show-problems"]')?.textContent).toContain('1 problem');
        await click('[data-action="show-problems"]');
        expect(findAll('[data-problem]')[0]?.textContent).toContain('steps[0].blocks[1]');
        await click('[data-action="close-problems"]');
        expect(find('[data-broken-block]')).not.toBeNull();
        await click('[data-mode="test"]');
        expect(find('[data-canvas-block]')).toBeNull();
        expect(find('[data-designer-canvas]')?.textContent).toContain('Hello there');
        expect(find('[data-left-out]')).not.toBeNull();
    });

    it('adds, renames, moves and removes steps, then saves', async () => {
        await mountAt('/designer/half');
        await click('[data-action="add-step"]');
        expect(railLabels()).toEqual(['One', 'New step']);
        expect(find('[data-unsaved]')).not.toBeNull();
        await click('[data-rail-step="2"] [data-action="rename-step"]');
        const input = find('[data-rename-input]') as HTMLInputElement;
        input.value = 'Two';
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        await nextTick();
        expect(railLabels()).toEqual(['One', 'Two']);
        await click('[data-rail-step="2"] [data-action="move-step-up"]');
        expect(railLabels()).toEqual(['Two', 'One']);
        await click('[data-rail-step="2"] [data-action="remove-step"]');
        await click('[data-action="confirm-remove-step"]');
        expect(railLabels()).toEqual(['Two']);
        await click('[data-action="save-world"]');
        expect(find('[data-unsaved]')).toBeNull();
        expect(
            useWorldStore()
                .worldById('half')
                ?.steps.map((step) => step.label)
        ).toEqual(['Two']);
    });

    it('edits the world name in World Settings', async () => {
        await mountAt('/designer/half');
        await click('[data-action="world-settings"]');
        const name = find('[data-setting="name"]') as HTMLInputElement;
        name.value = 'Whole';
        name.dispatchEvent(new Event('input'));
        await nextTick();
        expect(find('[data-designer-name]')?.textContent).toBe('Whole');
    });

    it('asks before leaving with unsaved changes: Cancel stays, Discard leaves', async () => {
        await mountAt('/designer/half');
        await click('[data-action="exit-designer"]');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'));
        await router.push('/designer/half');
        await nextTick();
        await click('[data-action="add-step"]');
        await click('[data-action="exit-designer"]');
        await vi.waitFor(() => expect(find('[data-leave]')).not.toBeNull());
        expect(router.currentRoute.value.path).toBe('/designer/half');
        await click('[data-action="cancel-leave"]');
        expect(find('[data-leave]')).toBeNull();
        await click('[data-action="exit-designer"]');
        await vi.waitFor(() => expect(find('[data-leave]')).not.toBeNull());
        await click('[data-action="discard-leave"]');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'));
        expect(useWorldStore().worldById('half')?.steps).toHaveLength(1);
    });
});
