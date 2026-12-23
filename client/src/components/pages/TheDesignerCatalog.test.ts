import { testStorage } from '@/test/test-storage';
import { router } from '@/router';
import { useDesignerStore } from '@/store/designer-store';
import { WORLDS_KEY } from '@/utils/storage/storage-util';
import testWorld from '@/worlds/test-world.json';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';
import { mountComponent } from '@/test/mount-component-test-helper';

const MINE = { ...testWorld, id: 'mine', name: 'My World' };
const pagedTalents = testWorld.talents.filter((talent) => 'blocks' in talent).length;

let unmount: () => void = () => {};

async function mountAt(path: string) {
    const mounted = mountComponent(() => h(RouterView), { pinia: true, router });
    unmount = mounted.unmount;
    await router.push(path);
    await nextTick();
    return mounted.root;
}

const find = (selector: string) => document.body.querySelector<HTMLElement>(selector);
const findAll = (selector: string) => Array.from(document.body.querySelectorAll<HTMLElement>(selector));
async function click(selector: string) {
    const element = find(selector);
    if (!element) throw new Error(`nothing matches ${selector}`);
    element.click();
    await nextTick();
}
async function type(selector: string, value: string) {
    const input = find(selector) as HTMLInputElement | null;
    if (!input) throw new Error(`nothing matches ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await nextTick();
}

/** Types a name into the drawer's Name field and leaves it (which makes the name unique within its kind). */
async function rename(name: string) {
    await type('[data-data-properties] [data-field="name"]', name);
    find('[data-data-properties] [data-field="name"]')?.dispatchEvent(new Event('blur'));
    await nextTick();
}

/** New Data: lists the kind, presses its New button (which adds an "Untitled …" item) and renames it. */
async function newData(kind: 'path' | 'talent' | 'list', name: string) {
    await click(`[data-filter="${kind}"]`);
    await click('[data-action="new-data"]');
    await rename(name);
}

const talentIndex = (id: string) => testWorld.talents.findIndex((talent) => talent.id === id);
const rawId = (item: unknown) => (typeof item === 'string' ? item : (item as { id: string }).id);
const dataNames = () => findAll('[data-data-item] .rail-item__label').map((label) => label.textContent);

describe('TheDesignerPage: Data', () => {
    // The designer route is lazy-loaded, so the first mount pays for importing and transforming the whole page
    // (seconds under a loaded full run). Pay it once here, outside any test's own timeout.
    beforeAll(async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([MINE]));
        await mountAt('/designer/mine');
        unmount();
    }, 60_000);

    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([MINE]));
    });

    it('lists talent pages under the talent picker step, and data in its own mode', async () => {
        await mountAt('/designer/mine');
        expect(findAll('[data-rail-talent-page]')).toHaveLength(pagedTalents);
        // Talent rows share the step row component (and so its look), without a drag grip.
        expect(findAll('[data-rail-talent-page].rail-item')).toHaveLength(pagedTalents);
        expect(find('[data-rail-talent-page] [data-drag-handle]')).toBeNull();
        expect(find('[data-data-panel]')).toBeNull();
        await click('[data-panel="data"]');
        expect(find('[data-steps-panel]')).toBeNull();
        // Data mode has no block canvas; the first path is selected, its form on the canvas and its name in the drawer.
        expect(find('[data-designer-canvas]')).toBeNull();
        expect(find('[data-data-canvas] [data-path-form]')).not.toBeNull();
        expect(find('[data-properties-drawer] [data-data-properties] [data-field="name"]')).not.toBeNull();
        expect(find('[data-properties-drawer] [data-item-id]')).not.toBeNull();
        expect(find('[data-data-canvas] [data-field="name"]')).toBeNull();
        // One category at a time, paths first; there is no "All".
        expect(find('[data-filter="all"]')).toBeNull();
        expect(findAll('[data-data-item]')).toHaveLength(testWorld.paths.length);
        expect(findAll('[data-data-item]').every((item) => item.dataset.kind === 'path')).toBe(true);
        expect(find('[data-data-item][data-kind="path"] .fa-route')).not.toBeNull();
        // Core and other talents are one category: core first, then a rule, then the rest.
        expect(find('[data-filter="core"]')).toBeNull();
        await click('[data-filter="talent"]');
        expect(findAll('[data-data-item][data-kind="talent"]')).toHaveLength(testWorld.talents.length);
        expect(find('[data-data-item][data-kind="talent"] .talent-icon')).not.toBeNull();
        const cores = testWorld.talents.filter((talent) => talent.core).length;
        const rows = findAll('[data-data-item], [data-core-rule]');
        expect(findAll('[data-core-rule]')).toHaveLength(cores > 0 && cores < testWorld.talents.length ? 1 : 0);
        expect(rows.findIndex((row) => row.hasAttribute('data-core-rule'))).toBe(cores);
        await click('[data-filter="list"]');
        expect(findAll('[data-data-item]')).toHaveLength(Object.keys(testWorld.lists).length);
        expect(find('[data-data-item][data-kind="list"] .fa-shapes')).not.toBeNull();
        await click('[data-panel="steps"]');
        expect(find('[data-steps-panel]')).not.toBeNull();
    });

    it('filters and searches the data', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        expect(findAll('[data-data-item]').every((item) => item.dataset.kind === 'list')).toBe(true);
        await click('[data-filter="talent"]');
        await type('[data-field="data-search"]', 'mastery');
        expect(dataNames()).toEqual(['Weapon Mastery']);
        // Search spans both groups; the rule hides when one group is empty.
        expect(find('[data-core-rule]')).toBeNull();
        await type('[data-field="data-search"]', 'a');
        expect(dataNames().length).toBeGreaterThan(1);
        await type('[data-field="data-search"]', 'zzz');
        expect(find('[data-data-no-match]')).not.toBeNull();
    });

    it('shows an add button instead of the list, and hides the properties panel, when a category is empty', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        for (let i = 0; i < testWorld.paths.length; i++) useDesignerStore().removePath(0);
        await nextTick();
        expect(find('[data-data-empty] [data-action="add-first"]')).not.toBeNull();
        expect(find('[data-properties-drawer]')).toBeNull();
        expect(find('[data-data-empty] [data-action="add-first"]')?.textContent).toContain('New Path');
        await click('[data-data-empty] [data-action="add-first"]');
        expect(dataNames()).toEqual(['Untitled Path']);
        expect(find('[data-data-canvas] [data-path-form]')).not.toBeNull();
    });

    it('opens a talent’s page in Steps mode from its form', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        const paged = testWorld.talents.find((talent) => 'blocks' in talent)!;
        await click('[data-filter="talent"]');
        await click(`[data-data-item="talent-${talentIndex(paged.id)}"] [data-action="select-data"]`);
        expect(find('[data-talent-form] [data-action="edit-page"]')?.textContent).toContain('Open page');
        await click('[data-talent-form] [data-action="edit-page"]');
        expect(find('[data-steps-panel]')).not.toBeNull();
        expect(find('[data-talent-page-header]')).not.toBeNull();
        expect(find(`[data-rail-talent-page].rail-item--current`)).not.toBeNull();
    });

    it('opens a talent page’s properties from the drawer in Data mode', async () => {
        await mountAt('/designer/mine');
        const paged = talentIndex(testWorld.talents.find((talent) => 'blocks' in talent)!.id);
        // Data mode last listed paths; the button still lands on the talent.
        await click('[data-panel="data"]');
        await click('[data-panel="steps"]');
        useDesignerStore().selectTalentPage(paged);
        await nextTick();
        expect(find('[data-talent-page-header] [data-action="talent-properties"]')).toBeNull();
        expect(find('[data-talent-form]')).toBeNull();
        // The note on when players see the page sits in the drawer above the button, not in the canvas header.
        expect(find('[data-talent-page-header]')?.textContent).not.toContain('right after the talent step');
        expect(
            find('[data-properties-drawer] [data-talent-page-note] + [data-action="talent-properties"]')
        ).not.toBeNull();
        const button = find('[data-properties-drawer] [data-action="talent-properties"]');
        expect(button?.textContent).toContain('Talent properties');
        expect(button?.querySelector('.fa-sliders-h')).not.toBeNull();
        expect(find('[data-drawer-rule] + [data-block-palette]')).not.toBeNull();
        await click('[data-properties-drawer] [data-action="talent-properties"]');
        expect(find('[data-steps-panel]')).toBeNull();
        expect(find('[data-filter="talent"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(find(`[data-data-item="talent-${paged}"]`)?.classList.contains('rail-item--current')).toBe(true);
        expect(find('[data-data-canvas] [data-talent-form]')).not.toBeNull();
        expect(find('[data-properties-drawer] [data-data-properties][data-kind="talent"]')).not.toBeNull();
    });

    it('shows the Talent properties button but no palette on a talent page not yet started', async () => {
        await mountAt('/designer/mine');
        const plain = testWorld.talents.findIndex((talent) => !('blocks' in talent));
        useDesignerStore().selectTalentPage(plain);
        await nextTick();
        expect(find('[data-talent-page-header] [data-action="add-page"]')).not.toBeNull();
        expect(find('[data-properties-drawer] [data-action="talent-properties"]')).not.toBeNull();
        expect(find('[data-drawer-rule]')).toBeNull();
        expect(find('[data-block-palette]')).toBeNull();
    });

    it('shows a Page badge on talents that have a page', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        const paged = testWorld.talents.find((talent) => 'blocks' in talent)!;
        await click('[data-filter="talent"]');
        const index = talentIndex(paged.id);
        expect(find(`[data-data-item="talent-${index}"] [data-talent-page-badge]`)?.textContent?.trim()).toBe('Page');
        expect(find(`[data-data-item="talent-${index}"] .fa-file-alt`)).toBeNull();
    });

    it('shows a picked list as a table and edits the selected row in the drawer', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        await click('[data-data-item="list-story.backgrounds"] [data-action="select-data"]');
        const count = testWorld.lists['story.backgrounds'].items.length;
        const rows = () => findAll('[data-list-properties] [data-list-item]');
        const stored = () =>
            (useDesignerStore().draft?.lists as Record<string, { items: unknown[] }>)['story.backgrounds'];
        expect(rows()).toHaveLength(count);
        expect(find('[data-list-item="0"] [data-drag-handle] .fa-grip-vertical')).not.toBeNull();
        expect(find('[data-list-item="0"] [data-cell="description"]')?.textContent).toContain('Wise in');
        expect(find('[data-list-item="0"] [data-cell="payload"]')?.textContent?.trim()).toBe(
            JSON.stringify((stored().items[0] as { payload: unknown }).payload)
        );
        // With no row selected, the drawer shows the list's own Properties.
        expect(find('[data-data-properties][data-kind="list"]')).not.toBeNull();

        await click('[data-list-item="1"]');
        expect(find('[data-list-item="1"]')?.getAttribute('aria-selected')).toBe('true');
        expect(find('[data-data-properties]')).toBeNull();
        const drawer = '[data-list-item-properties]';
        expect((find(`${drawer} [data-field="id"]`) as HTMLInputElement).value).toBe(rawId(stored().items[1]));
        await type(`${drawer} [data-field="name"]`, 'Ash Walker');
        await type(`${drawer} [data-field="description"]`, 'Walks on ash.');
        await type(`${drawer} textarea[data-field="payload"]`, '["a", "b", "c"]');
        expect(stored().items[1]).toMatchObject({
            label: 'Ash Walker',
            description: 'Walks on ash.',
            payload: ['a', 'b', 'c']
        });
        expect(find('[data-list-item="1"] [data-cell="name"]')?.textContent?.trim()).toBe('Ash Walker');

        await type(`${drawer} [data-field="id"]`, 'Bad Id');
        expect(find(`${drawer} [data-field="id"]`)?.getAttribute('aria-invalid')).toBe('true');
        find(`${drawer} [data-field="id"]`)?.dispatchEvent(new Event('blur'));
        await nextTick();
        expect((find(`${drawer} [data-field="id"]`) as HTMLInputElement).value).toBe(rawId(stored().items[1]));
        await type(`${drawer} [data-field="id"]`, 'ash-walker');
        find(`${drawer} [data-field="id"]`)?.dispatchEvent(new Event('blur'));
        await nextTick();
        expect(rawId(stored().items[1])).toBe('ash-walker');

        await click(`${drawer} [data-action="remove-list-item"]`);
        expect(rows()).toHaveLength(count - 1);
        expect(find(drawer)).toBeNull();

        await click('[data-list-properties] [data-action="list-item-add"]');
        expect(rows()).toHaveLength(count);
        expect(find(`[data-list-item="${count - 1}"]`)?.getAttribute('aria-selected')).toBe('true');
        expect(find(drawer)).not.toBeNull();
    });

    it('adds a path, gives it an optional core talent and talents, and removes it after a confirm', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await newData('path', 'Rogue');
        expect(find('[data-path-form]')).not.toBeNull();
        expect(dataNames()).toContain('Rogue');
        // The id is a uuid, shown in the drawer, and renaming leaves it alone.
        const rogueId = (useDesignerStore().draft?.paths as { id: string }[])[testWorld.paths.length].id;
        expect(rogueId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
        expect((find('[data-data-properties] [data-field="id"]') as HTMLInputElement).value).toBe(rogueId);
        await rename('Rogues');
        expect((useDesignerStore().draft?.paths as { id: string }[])[testWorld.paths.length].id).toBe(rogueId);
        await rename('Rogue');
        expect(find('[data-path-form] [data-field="id"]')).toBeNull();
        // The core talent is optional: a new path starts unticked with the select disabled, then ticking enables it.
        const rogue = () => (useDesignerStore().draft?.paths as Record<string, unknown>[])[testWorld.paths.length];
        const tick = find('[data-path-form] [data-field="coreTalentOn"]') as HTMLInputElement;
        const core = find('[data-path-form] [data-field="coreTalent"]') as HTMLSelectElement;
        const coreIds = testWorld.talents.filter((talent) => talent.core).map((talent) => talent.id);
        expect(rogue()).not.toHaveProperty('coreTalent');
        expect(tick.checked).toBe(false);
        expect(core.disabled).toBe(true);
        // A browser leaves nothing selected here; ticking must bring the prompt back.
        core.selectedIndex = -1;
        tick.click();
        await nextTick();
        expect(tick.checked).toBe(true);
        expect(core.disabled).toBe(false);
        // Ticked with nothing picked, the draft still has no core talent and the select has no "(none)".
        expect(rogue()).not.toHaveProperty('coreTalent');
        const offered = Array.from(core.options).map((option) => option.value);
        expect(offered).toEqual(expect.arrayContaining(coreIds));
        expect(Array.from(core.options).map((option) => option.textContent)).not.toContain('(none)');
        expect(core.selectedOptions[0]?.textContent).toBe('Pick a core talent');
        expect(core.selectedOptions[0]?.disabled).toBe(true);
        expect(offered).not.toContain('bulwark');
        core.value = coreIds[1];
        core.dispatchEvent(new Event('change'));
        await nextTick();
        expect(rogue().coreTalent).toBe(coreIds[1]);
        // Unticking removes the key; ticking again starts with nothing picked.
        tick.click();
        await nextTick();
        expect(rogue()).not.toHaveProperty('coreTalent');
        expect(core.disabled).toBe(true);
        tick.click();
        await nextTick();
        expect(core.value).not.toBe(coreIds[1]);
        core.value = coreIds[1];
        core.dispatchEvent(new Event('change'));
        await nextTick();
        // Undo puts the ticked state back with the draft: first the pick goes, then the untick is redone.
        useDesignerStore().undo();
        await nextTick();
        expect(rogue()).not.toHaveProperty('coreTalent');
        expect(tick.checked).toBe(false);
        useDesignerStore().undo();
        await nextTick();
        expect(rogue().coreTalent).toBe(coreIds[1]);
        expect(tick.checked).toBe(true);
        // Talents tied to the path are picked from the non-core talents.
        await click('[data-path-form] [data-action="list-add"]');
        const pick = find('[data-path-form] [data-list="talents"] select') as HTMLSelectElement;
        expect(Array.from(pick.options).map((option) => option.value)).not.toContain(coreIds[0]);
        pick.value = 'bulwark';
        pick.dispatchEvent(new Event('change'));
        await nextTick();
        expect(rogue().talents).toEqual(['bulwark']);
        await click('[data-action="remove-path"]');
        expect(find('[data-remove-path]')?.textContent).toContain('Rogue');
        await click('[data-action="confirm-remove-path"]');
        expect(dataNames()).not.toContain('Rogue');
    });

    it('adds talents from New Data, each showing its own category', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await newData('talent', 'Grit');
        expect(find('[data-filter="talent"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(find('[data-talent-form] [data-field="path"]')).toBeNull();
        // Ticking core lists it with the core talents (above the rule), still selected.
        const core = find('[data-talent-form] [data-field="core"]') as HTMLInputElement;
        core.click();
        await nextTick();
        expect(find('[data-filter="talent"]')?.getAttribute('aria-pressed')).toBe('true');
        expect(dataNames()).toContain('Grit');
        const rows = findAll('[data-data-item], [data-core-rule]');
        const grit = rows.findIndex((row) => row.textContent?.includes('Grit'));
        expect(grit).toBeLessThan(rows.findIndex((row) => row.hasAttribute('data-core-rule')));
        await newData('talent', 'Dodge');
        expect(find('[data-filter="talent"]')?.getAttribute('aria-pressed')).toBe('true');
        expect((find('[data-talent-form] [data-field="core"]') as HTMLInputElement).checked).toBe(false);
        expect(find(`[data-data-item="talent-${testWorld.talents.length + 1}"]`)?.classList).toContain(
            'rail-item--current'
        );
        // Core talents first, then the rest, each group sorted by name.
        const names = dataNames();
        const coreCount = names.indexOf('Alchemist') >= 0 ? findAll('[data-core-rule] ~ *').length : 0;
        const split = names.length - coreCount;
        const sorted = (list: (string | null)[]) => [...list].sort((a, b) => a!.localeCompare(b!));
        expect(names.slice(0, split)).toEqual(sorted(names.slice(0, split)));
        expect(names.slice(split)).toEqual(sorted(names.slice(split)));
    });

    it('adds a list from New Data', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await newData('list', 'Loot');
        const ids = Object.keys(useDesignerStore().draft?.lists as object);
        const id = ids[ids.length - 1];
        expect(find(`[data-data-item="list-${id}"]`)?.classList.contains('rail-item--current')).toBe(true);
        expect(find('[data-action="new-data"]')?.textContent).toContain('New List');
        await rename('Spoils');
        expect(dataNames()).toContain('Spoils');
        expect(find(`[data-data-item="list-${id}"]`)).not.toBeNull();
    });

    it('names new data "Untitled …", numbering clashes, and numbers a clashing rename on blur', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="talent"]');
        expect(find('[data-action="new-data"]')?.textContent).toContain('New Talent');
        await click('[data-action="new-data"]');
        await click('[data-action="new-data"]');
        expect(dataNames()).toEqual(expect.arrayContaining(['Untitled Talent', 'Untitled Talent (2)']));
        expect(find('[data-data-heading]')?.textContent).toBe('Untitled Talent (2)');
        const name = () => (find('[data-data-properties] [data-field="name"]') as HTMLInputElement).value;
        // Typing keeps the clash until the field is left; then it is numbered.
        await type('[data-data-properties] [data-field="name"]', 'Untitled Talent');
        expect(name()).toBe('Untitled Talent');
        find('[data-data-properties] [data-field="name"]')?.dispatchEvent(new Event('blur'));
        await nextTick();
        expect(name()).toBe('Untitled Talent (2)');
        // Paths and talents are named apart: a path may share a talent's name.
        await click('[data-filter="path"]');
        await click('[data-action="new-data"]');
        await rename('Untitled Talent');
        expect(name()).toBe('Untitled Talent');
    });

    it('starts a page for a talent and adds a block to it', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        const plain = testWorld.talents.findIndex((talent) => !('blocks' in talent));
        await click('[data-filter="talent"]');
        await click(`[data-data-item="talent-${plain}"] [data-action="select-data"]`);
        expect(find('[data-talent-page-status]')).not.toBeNull();
        await click('[data-talent-form] [data-action="add-page"]');
        // The page opens in Steps mode.
        expect(find('[data-steps-panel]')).not.toBeNull();
        expect(find('[data-talent-page-header]')).not.toBeNull();
        expect(findAll('[data-rail-talent-page]')).toHaveLength(pagedTalents + 1);
        expect(find('[data-block-palette]')).not.toBeNull();
        // Dragging is SortableJS's; the palette's drop hands the tile to dropBlock.
        useDesignerStore().dropBlock('text', { list: [], index: 0 });
        await nextTick();
        expect(findAll('[data-canvas-block]')).toHaveLength(1);
    });

    it('shows players a prerequisite’s own message when it has one, else the generated one', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="talent"]');
        await click(`[data-data-item="talent-${talentIndex('arcane-training')}"] [data-action="select-data"]`);
        const message = () => find('[data-prerequisite] [data-field="message"]') as HTMLInputElement;
        const hint = () => message().closest('.field')?.querySelector('.field__hint')?.textContent ?? '';
        expect(hint()).toContain('Not for spellcasters: you already cast spells.');
        expect(message().placeholder).toBe('Not for characters with spellcaster');
        await type('[data-prerequisite] [data-field="message"]', '   ');
        expect(hint()).toContain('Not for characters with spellcaster');
    });

    it('adds an effect to a path, changes its stat and amount, and removes it', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="path"]');
        await click('[data-data-item="path-0"] [data-action="select-data"]');
        const effects = () => (useDesignerStore().draft?.paths as { effects?: unknown[] }[])[0].effects;
        const add = findAll('[data-path-form] [data-action="list-add"]').at(-1);
        expect(add?.textContent).toContain('Add effect');
        add?.click();
        await nextTick();
        expect(effects()).toEqual([{ kind: 'stat', bind: 'stats', stat: 'brawn', amount: 1 }]);
        await click('[data-effect] [data-field="stat"]');
        await click('[data-select-options] [data-option="stats.wits"]');
        await type('[data-effect] [data-field="amount"]', '-2');
        expect(effects()).toEqual([{ kind: 'stat', bind: 'stats', stat: 'wits', amount: -2 }]);
        await click('[data-effect] [data-field="kind"]');
        await click('[data-select-options] [data-option="list"]');
        await click('[data-effect] [data-field="list"]');
        await click('[data-select-options] [data-option="heritage.wises"]');
        await type('[data-effect] [data-list="entries"] input', 'War');
        expect(effects()).toEqual([{ kind: 'list', bind: 'heritage.wises', entries: ['War'] }]);
        findAll('[data-list="effects"] [data-action="list-remove"]').at(-1)?.click();
        await nextTick();
        expect(effects()).toBeUndefined();
    });
});
