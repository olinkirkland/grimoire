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

/** Types into the drawer's Id field and leaves it. */
async function retype(id: string) {
    await type('[data-data-properties] [data-field="id"]', id);
    find('[data-data-properties] [data-field="id"]')?.dispatchEvent(new Event('blur'));
    await nextTick();
}

const idField = () => find('[data-data-properties] [data-field="id"]') as HTMLInputElement;
const idError = () => find('[data-data-properties] [data-field-error]')?.textContent ?? null;
const talentIndex = (id: string) => testWorld.talents.findIndex((talent) => talent.id === id);
const dataNames = () => findAll('[data-data-item] .rail-item__label').map((label) => label.textContent);

describe('TheDesignerPage: Data ids', () => {
    // The designer route is lazy-loaded; pay for the first import once, outside any test's own timeout.
    beforeAll(async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([MINE]));
        await mountAt('/designer/mine');
        unmount();
    }, 60_000);

    beforeEach(() => {
        localStorage.clear();
        testStorage.setItem(WORLDS_KEY, JSON.stringify([MINE]));
    });

    it('removes a list after a confirm that counts its uses, and the Problems flag what is left', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        await click('[data-data-item="list-magic.schools"] [data-action="select-data"]');
        const designer = useDesignerStore();
        expect(designer.loaded?.errors).toEqual([]);
        await click('[data-data-properties] [data-action="remove-list"]');
        expect(find('[data-remove-list]')?.textContent).toContain('2 places in the system still use it');
        await click('[data-action="confirm-remove-list"]');
        expect(Object.keys(designer.draft?.lists as object)).not.toContain('magic.schools');
        expect(find('[data-data-item="list-magic.schools"]')).toBeNull();
        // Another list is selected; nothing points at the removed one.
        expect(designer.selection?.kind).toBe('list');
        expect(designer.selection?.kind === 'list' && designer.selection.id).not.toBe('magic.schools');
        expect(designer.loaded?.errors.length).toBe(2);
    });

    it('says when nothing uses a list', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        await click('[data-action="new-data"]');
        await click('[data-data-properties] [data-action="remove-list"]');
        expect(find('[data-remove-list]')?.textContent).toContain('Nothing in the system uses it');
    });

    it('edits an id: errors while typing, reverts a bad one, renames every reference on blur', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="talent"]');
        await click(`[data-data-item="talent-${talentIndex('spellcraft')}"] [data-action="select-data"]`);
        expect(idField().value).toBe('spellcraft');
        expect(idError()).toBeNull();
        await type('[data-data-properties] [data-field="id"]', 'Magic Spellcraft');
        expect(idError()).toContain('lowercase');
        expect(idField().getAttribute('aria-invalid')).toBe('true');
        await retype('magic..spellcraft');
        expect(idField().value).toBe('spellcraft');
        expect(idError()).toBeNull();
        await retype('bulwark');
        expect(idField().value).toBe('spellcraft');
        await type('[data-data-properties] [data-field="id"]', 'bulwark');
        expect(idError()).toContain('already has this id');
        await retype('magic.spellcraft');
        const designer = useDesignerStore();
        const wizard = (designer.draft?.paths as { id: string; coreTalent: string }[]).find((p) => p.id === 'wizard');
        expect(wizard?.coreTalent).toBe('magic.spellcraft');
        expect(designer.loaded?.errors).toEqual([]);
        expect(idField().value).toBe('magic.spellcraft');
        // The talent now sits under a "magic" header, still selected.
        expect(find('[data-data-header="magic"]')?.textContent?.trim()).toBe('magic');
        expect(find('[data-data-item][aria-current], [data-data-item] [aria-current]')).not.toBeNull();
    });

    it('shows the selected id as a trail under the heading and follows a change', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        await click('[data-data-item="list-story.traits"] [data-action="select-data"]');
        expect(find('[data-data-id]')?.textContent).toBe('story · traits');
        await retype('traits');
        expect(find('[data-data-id]')?.textContent).toBe('traits');
        await retype('a.b.c');
        expect(find('[data-data-id]')?.textContent).toBe('a · b · c');
    });

    it('shows the description and payload columns of the items table only while some item has one', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        await click('[data-action="new-data"]');
        const columns = () => findAll('[data-list-table] [role="columnheader"]').length;
        const cells = (cell: string) => findAll(`[data-list-item] [data-cell="${cell}"]`).length;
        expect(columns()).toBe(2);
        expect(cells('description') + cells('payload')).toBe(0);
        const designer = useDesignerStore();
        const id = designer.selection?.kind === 'list' ? designer.selection.id : '';
        designer.setListItem(id, 0, 'description', 'Something');
        await nextTick();
        expect(columns()).toBe(3);
        expect(cells('description')).toBe(1);
        designer.setListItem(id, 0, 'payload', { a: 1 });
        await nextTick();
        expect(columns()).toBe(4);
        designer.setListItem(id, 0, 'description', '  ');
        await nextTick();
        expect(columns()).toBe(3);
        expect(cells('payload')).toBe(1);
    });

    it('renames a selected list, keeping it selected', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        await click('[data-data-item="list-story.traits"] [data-action="select-data"]');
        await retype('personality.traits');
        const designer = useDesignerStore();
        expect(designer.selection).toEqual({ kind: 'list', id: 'personality.traits' });
        expect(designer.loaded?.errors).toEqual([]);
        expect(find('[data-data-properties] [data-item-missing]')).toBeNull();
    });

    it('shows dotted ids under static category headers, kept for a search', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        const header = (path: string) => find(`[data-data-header="${path}"]`);
        expect(header('look')?.textContent?.trim()).toBe('look');
        expect(header('magic.spell')?.textContent?.trim()).toBe('spell');
        // Headers are labels: nothing to click.
        expect(header('look')?.querySelector('button')).toBeNull();
        expect(find('[data-data-item="list-look.age"]')).not.toBeNull();
        await type('[data-field="data-search"]', 'look.a');
        expect(header('look')).not.toBeNull();
        expect(header('names')).toBeNull();
        expect(find('[data-data-item="list-look.age"]')).not.toBeNull();
        expect(find('[data-data-item="list-look.body"]')).toBeNull();
        await type('[data-field="data-search"]', '');
        expect(header('names')).not.toBeNull();
        expect(dataNames().length).toBeGreaterThan(0);
    });
});
