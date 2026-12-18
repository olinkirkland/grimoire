import i18n from '@/i18n/locale';
import { router } from '@/router';
import { parseWorld, type Character } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { withSnapshot } from '@/utils/character-io';
import { CHARACTERS_KEY, WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

const OTHER = { ...testWorld, id: 'other-world', name: 'Other World' };

async function mountHome() {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const app = createApp({ render: () => h(RouterView) });
    app.use(i18n);
    app.use(pinia);
    app.use(router);
    app.mount(root);
    await router.push('/');
    await nextTick();
    const unmount = () => {
        app.unmount();
        root.remove();
    };
    return { root, unmount, worlds: useWorldStore(), characters: useCharacterStore() };
}

/** Modals are teleported to the body. */
const find = (selector: string) => document.body.querySelector<HTMLElement>(selector);
const click = async (selector: string) => {
    const element = find(selector);
    if (!element) throw new Error(`nothing matches ${selector}`);
    element.click();
    await nextTick();
};
const rowNames = () =>
    Array.from(document.body.querySelectorAll('[data-world-row] strong')).map((name) => name.textContent);

async function openManage() {
    await click('[data-action="manage-worlds"]');
    expect(find('[data-manage-worlds]')).not.toBeNull();
}

function openCard(root: HTMLElement, name: string) {
    const card = Array.from(root.querySelectorAll('.character-card')).find(
        (candidate) => candidate.querySelector('h2')?.textContent === name
    );
    const button = card?.querySelector<HTMLButtonElement>('button.open');
    if (!button) throw new Error(`no card for ${name}`);
    button.click();
}

describe('world panel and Manage worlds', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
    });

    it('shows the current world at the foot of Home', async () => {
        const { root, unmount } = await mountHome();
        expect(root.querySelector('[data-world-name]')?.textContent).toBe('Grimwild (Default)');
        unmount();
    });

    it('lists the worlds; the default has no Edit or Delete and is marked as in use', async () => {
        localStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        const { unmount } = await mountHome();
        await openManage();
        expect(rowNames()).toEqual(['Grimwild (Default)', 'Other World']);
        const defaultRow = find(`[data-world-row="${DEFAULT_WORLD_ID}"]`);
        expect(defaultRow?.classList.contains('manage-worlds__row--active')).toBe(true);
        expect(defaultRow?.textContent).toContain('In use');
        expect(defaultRow?.querySelector('[data-action="edit-world"]')).toBeNull();
        expect(defaultRow?.querySelector('[data-action="delete-world"]')).toBeNull();
        expect(defaultRow?.querySelector('[data-action="use-world"]')).toBeNull();
        const otherRow = find('[data-world-row="other-world"]');
        expect(otherRow?.querySelector('[data-action="edit-world"]')).not.toBeNull();
        expect(otherRow?.querySelector('[data-action="delete-world"]')).not.toBeNull();
        unmount();
    });

    it('makes a new world, duplicates one and switches to it', async () => {
        const { root, worlds, unmount } = await mountHome();
        await openManage();
        await click('[data-action="new-world"]');
        await click(`[data-world-row="${DEFAULT_WORLD_ID}"] [data-action="duplicate-world"]`);
        expect(rowNames()).toEqual(['Grimwild (Default)', 'Untitled World', 'Grimwild (Default) (copy)']);
        const copyId = worlds.entries[2]?.id ?? '';
        await click(`[data-world-row="${copyId}"] [data-action="use-world"]`);
        expect(worlds.world.id).toBe(copyId);
        expect(root.querySelector('[data-world-name]')?.textContent).toBe('Grimwild (Default) (copy)');
        unmount();
    });

    it('imports a world file, and says why an invalid one was refused', async () => {
        const { worlds, unmount } = await mountHome();
        await openManage();
        const input = find('[data-world-import-input]') as HTMLInputElement;
        const upload = (text: string) => {
            Object.defineProperty(input, 'files', { value: [new File([text], 'w.json')], configurable: true });
            input.dispatchEvent(new Event('change'));
        };
        upload(JSON.stringify({ ...testWorld, id: 'bad', paths: 'none' }));
        await vi.waitFor(() => expect(find('[data-world-import-error]')?.textContent).toContain('paths'));
        expect(worlds.entries).toHaveLength(1);
        upload(JSON.stringify(OTHER));
        await vi.waitFor(() => expect(rowNames()).toContain('Other World'));
        expect(find('[data-world-import-error]')).toBeNull();
        unmount();
    });

    it('Edit opens the designer for that world', async () => {
        localStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        const { root, unmount } = await mountHome();
        await openManage();
        const push = vi.spyOn(router, 'push');
        await click('[data-world-row="other-world"] [data-action="edit-world"]');
        // Wait for the navigation itself (it loads the designer page on demand), not for a timeout.
        expect(push).toHaveBeenCalledTimes(1);
        await push.mock.results[0]?.value;
        push.mockRestore();
        await nextTick();
        expect(router.currentRoute.value.path).toBe('/designer/other-world');
        expect(root.querySelector('[data-designer-name]')?.textContent).toBe('Other World');
        expect(find('[data-manage-worlds]')).toBeNull();
        unmount();
    });

    it('asks before deleting, warns about its characters, and falls back to the default', async () => {
        localStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([{ ...sampleCharacter(), worldId: 'other-world' }]));
        const { worlds, characters, unmount } = await mountHome();
        worlds.setActive('other-world');
        await openManage();
        await click('[data-world-row="other-world"] [data-action="delete-world"]');
        expect(find('[data-delete-world]')?.textContent).toContain(
            "1 character was made in this world; it stays but can't be edited."
        );
        await click('[data-action="cancel-delete-world"]');
        expect(worlds.has('other-world')).toBe(true);
        await click('[data-world-row="other-world"] [data-action="delete-world"]');
        await click('[data-action="confirm-delete-world"]');
        expect(worlds.has('other-world')).toBe(false);
        expect(worlds.world.id).toBe(DEFAULT_WORLD_ID);
        expect(characters.characters).toHaveLength(1);
        unmount();
    });
});

describe('opening a character of another world', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
    });

    it('asks to switch; Cancel stays, Switch makes that world active and opens the editor', async () => {
        localStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([{ ...sampleCharacter(), worldId: 'other-world' }]));
        const { root, worlds, characters, unmount } = await mountHome();
        openCard(root, 'Ilsa');
        await nextTick();
        expect(find('[data-switch-world]')?.textContent).toContain(
            'This character belongs to Other World. Switch to that world?'
        );
        await click('[data-action="cancel-switch"]');
        expect(find('[data-switch-world]')).toBeNull();
        expect(worlds.world.id).toBe(DEFAULT_WORLD_ID);

        openCard(root, 'Ilsa');
        await nextTick();
        await click('[data-action="switch-world"]');
        expect(worlds.world.id).toBe('other-world');
        expect(characters.character.id).toBe('sample-ilsa');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toMatch(/^\/create\/step\//), {
            timeout: 10000
        });
        unmount();
    }, 15000);

    it('opens the character page when its world is no longer in the library', async () => {
        const parsed = parseWorld({ ...testWorld, id: 'gone-world' });
        if (!parsed.ok) throw new Error('bad world');
        const orphan = withSnapshot({ ...sampleCharacter(), worldId: 'gone-world' } as Character, parsed.value);
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([orphan]));
        const { root, characters, unmount } = await mountHome();
        expect(characters.characters).toHaveLength(1);
        openCard(root, 'Ilsa');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/sheet/sample-ilsa'), { timeout: 10000 });
        expect(find('[data-switch-world]')).toBeNull();
        await vi.waitFor(() => expect(root.querySelector('[data-action="export"]')).not.toBeNull());
        expect(root.querySelector('[data-action="edit"]')).toBeNull();
        unmount();
    }, 15000);

    it('runs an empty world: the flow has only Done, and a world with problems shows a notice', async () => {
        const { root, worlds, unmount } = await mountHome();
        worlds.setActive(worlds.create());
        await router.push('/create');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/create/step/step-1'), { timeout: 10000 });
        expect(root.querySelector('[data-world-problems]')).toBeNull();

        worlds.saveWorld(worlds.world.id, { name: 'Broken', steps: [{ id: 'one', label: 'One', blocks: [{}] }] });
        await router.push('/create');
        await vi.waitFor(() => expect(root.querySelector('[data-world-problems]')?.textContent).toContain('inspector'));
        expect(worlds.world.steps).toEqual([{ id: 'one', label: 'One', blocks: [] }]);
        unmount();
    }, 15000);
});
