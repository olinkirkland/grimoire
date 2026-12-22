import i18n from '@/i18n/locale';
import { router } from '@/router';
import { useDesignerStore } from '@/store/designer-store';
import { WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

const MINE = { ...testWorld, id: 'mine', name: 'My World' };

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
        localStorage.setItem(WORLDS_KEY, JSON.stringify([MINE]));
        await mountAt('/designer/mine');
        unmount();
    }, 60_000);

    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem(WORLDS_KEY, JSON.stringify([MINE]));
    });
    afterEach(() => unmount());

    it('removes a list after a confirm that counts its uses, and the Problems flag what is left', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        await click('[data-data-item="list-magic-schools"] [data-action="select-data"]');
        const designer = useDesignerStore();
        expect(designer.loaded?.errors).toEqual([]);
        await click('[data-data-properties] [data-action="remove-list"]');
        expect(find('[data-remove-list]')?.textContent).toContain('2 places in the world still use it');
        await click('[data-action="confirm-remove-list"]');
        expect(Object.keys(designer.draft?.lists as object)).not.toContain('magic-schools');
        expect(find('[data-data-item="list-magic-schools"]')).toBeNull();
        // Another list is selected; nothing points at the removed one.
        expect(designer.selection?.kind).toBe('list');
        expect(designer.selection?.kind === 'list' && designer.selection.id).not.toBe('magic-schools');
        expect(designer.loaded?.errors.length).toBe(2);
    });

    it('says when nothing uses a list', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        await click('[data-action="new-data"]');
        await click('[data-data-properties] [data-action="remove-list"]');
        expect(find('[data-remove-list]')?.textContent).toContain('Nothing in the world uses it');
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
        // The talent now sits in a "magic" folder, still selected.
        const folder = find('[data-data-folder="magic"]');
        expect(folder?.querySelector('[data-folder-count]')?.textContent).toBe('1');
        expect(find('[data-data-item][aria-current], [data-data-item] [aria-current]')).not.toBeNull();
    });

    it('renames a selected list, keeping it selected', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        await click('[data-data-item="list-traits"] [data-action="select-data"]');
        await retype('personality.traits');
        const designer = useDesignerStore();
        expect(designer.selection).toEqual({ kind: 'list', id: 'personality.traits' });
        expect(designer.loaded?.errors).toEqual([]);
        expect(find('[data-data-properties] [data-item-missing]')).toBeNull();
    });

    it('shows dotted ids as folders that open and close, and opens them for a search', async () => {
        await mountAt('/designer/mine');
        await click('[data-panel="data"]');
        await click('[data-filter="list"]');
        for (const id of ['look-age', 'look-body']) {
            await click(`[data-data-item="list-${id}"] [data-action="select-data"]`);
            await retype(id.replace('look-', 'look.'));
        }
        const folder = () => find('[data-data-folder="look"]');
        expect(folder()?.querySelector('[data-folder-count]')?.textContent).toBe('2');
        expect(folder()?.querySelector('button')?.getAttribute('aria-expanded')).toBe('true');
        expect(find('[data-data-item="list-look.age"]')).not.toBeNull();
        await click('[data-data-folder="look"] [data-action="toggle-folder"]');
        expect(folder()?.querySelector('button')?.getAttribute('aria-expanded')).toBe('false');
        expect(find('[data-data-item="list-look.age"]')).toBeNull();
        // The selected list was inside, so selecting another one there opens nothing until a search.
        await click('[data-data-item="list-traits"] [data-action="select-data"]');
        await type('[data-field="data-search"]', 'look.a');
        expect(find('[data-data-item="list-look.age"]')).not.toBeNull();
        expect(find('[data-data-item="list-look.body"]')).toBeNull();
        expect(folder()?.querySelector('[data-folder-count]')?.textContent).toBe('1');
        await type('[data-field="data-search"]', '');
        expect(find('[data-data-item="list-look.age"]')).toBeNull();
        expect(dataNames().length).toBeGreaterThan(0);
    });
});
