import i18n from '@/i18n/locale';
import { router } from '@/router';
import { WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

const MINE = { ...testWorld, id: 'mine', name: 'My World' };
const pagedTalents = testWorld.talents.filter((talent) => 'blocks' in talent).length;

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

describe('TheDesignerPage: Paths & Talents', () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem(WORLDS_KEY, JSON.stringify([MINE]));
    });
    afterEach(() => unmount());

    it('lists talent pages under the talent picker step, and shows paths with their talents, core first', async () => {
        await mountAt('/designer/mine');
        expect(findAll('[data-rail-talent-page]')).toHaveLength(pagedTalents);
        // Talent rows share the step row component (and so its look), without tools.
        expect(findAll('[data-rail-talent-page].rail-item')).toHaveLength(pagedTalents);
        expect(find('[data-rail-talent-page] [data-rail-tools]')).toBeNull();
        await click('[data-action="paths-talents"]');
        expect(findAll('[data-catalog-path]').map((group) => group.dataset.catalogPath)).toEqual(['fighter', 'wizard']);
        const fighter = findAll('[data-catalog-path="fighter"] [data-catalog-talent]');
        expect(fighter[0].textContent).toContain('Weapon Mastery');
        expect(find('[data-catalog-path=""]')).toBeNull();
        // Test mode shows the overview read-only.
        await click('[data-mode="test"]');
        expect(find('[data-action="add-path"]')).toBeNull();
        expect(find('[data-catalog-path] button')).toBeNull();
    });

    it('adds a path, edits it, and removes it after a confirm that counts its talents', async () => {
        await mountAt('/designer/mine');
        await click('[data-action="paths-talents"]');
        await click('[data-action="add-path"]');
        expect(find('[data-path-form]')).not.toBeNull();
        await type('[data-path-form] [data-field="name"]', 'Rogue');
        expect(find('[data-catalog-path="new-path"]')?.textContent).toContain('Rogue');
        await click('[data-catalog-path="new-path"] [data-action="add-talent"]');
        expect(find('[data-talent-form]')).not.toBeNull();
        expect((find('[data-talent-form] [data-field="core"]') as HTMLInputElement).checked).toBe(true);
        await click('[data-catalog-path="new-path"] [data-action="select-path"]');
        await click('[data-action="remove-path"]');
        expect(find('[data-remove-path]')?.textContent).toContain('1');
        await click('[data-action="confirm-remove-path"]');
        expect(find('[data-catalog-path="new-path"]')).toBeNull();
        // Its talent stays, with no path, and its dangling path shows as a problem.
        expect(find('[data-catalog-path=""]')?.textContent).toContain('New talent');
        await click('[data-catalog-path=""] [data-catalog-talent]');
        expect(find('[data-talent-form] [data-block-problems]')?.textContent).toContain('new-path');
    });

    it('starts a page for a talent and adds a block to it', async () => {
        await mountAt('/designer/mine');
        await click('[data-action="paths-talents"]');
        const talents = findAll('[data-catalog-path="fighter"] [data-catalog-talent]');
        const plain = talents.find((talent) => !talent.querySelector('[data-has-page]'));
        if (!plain) throw new Error('no talent without a page');
        plain.click();
        await nextTick();
        expect(find('[data-talent-page-status]')).not.toBeNull();
        await click('[data-talent-form] [data-action="add-page"]');
        expect(find('[data-talent-page-header]')).not.toBeNull();
        expect(findAll('[data-rail-talent-page]')).toHaveLength(pagedTalents + 1);
        expect(find('[data-block-palette]')).not.toBeNull();
        await click('[data-add-block="text"]');
        expect(findAll('[data-canvas-block]')).toHaveLength(1);
    });
    it('shows players a prerequisite’s own message when it has one, else the generated one', async () => {
        await mountAt('/designer/mine');
        await click('[data-action="paths-talents"]');
        const index = testWorld.talents.findIndex((talent) => talent.id === 'arcane-training');
        await click(`[data-catalog-talent="${index}"]`);
        const message = () => find('[data-prerequisite] [data-field="message"]') as HTMLInputElement;
        const hint = () => message().closest('.field')?.querySelector('.field__hint')?.textContent ?? '';
        expect(hint()).toContain('Not for spellcasters: you already cast spells.');
        expect(message().placeholder).toBe('Not for characters with spellcaster');
        await type('[data-prerequisite] [data-field="message"]', '   ');
        expect(hint()).toContain('Not for characters with spellcaster');
    });
});
