import { testStorage } from '@/test/test-storage';
import { router } from '@/router';
import { parseWorld, type Character } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { withSnapshot } from '@/utils/character/character-io';
import { CHARACTERS_KEY, WORLDS_KEY } from '@/utils/storage/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';
import { mountComponent } from '@/test/mount-component-test-helper';

const OTHER = { ...testWorld, id: 'other-world', name: 'Other World' };

async function mountHome() {
    const { root, unmount } = mountComponent(() => h(RouterView), { pinia: true, router });
    await router.push('/');
    await nextTick();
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
    Array.from(document.body.querySelectorAll('[data-world-row] [data-row-name]')).map((name) => name.textContent);

async function openManage() {
    await click('[data-action="manage-worlds"]');
    expect(find('[data-manage-worlds]')).not.toBeNull();
}

function openCard(root: HTMLElement, name: string) {
    const button = Array.from(root.querySelectorAll<HTMLButtonElement>('button.character-card')).find(
        (candidate) => candidate.querySelector('[data-card-name]')?.textContent === name
    );
    if (!button) throw new Error(`no card for ${name}`);
    button.click();
}

describe('Manage worlds', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
    });

    it('shows the way into the world library in the Home header, with no current world', async () => {
        const { root } = await mountHome();
        expect(root.querySelector('[data-home-header] [data-action="manage-worlds"]')?.textContent).toContain(
            'Manage Systems'
        );
        expect(root.querySelector('[data-world-name]')).toBeNull();
    });

    it('lists the worlds with no current marker; the default has no Edit or Delete, the others do', async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        await mountHome();
        await openManage();
        expect(rowNames()).toEqual(['Grimwild', 'Other World']);
        expect(document.body.querySelector('.manage-worlds__row--active')).toBeNull();
        expect(document.body.querySelector('[data-action="use-world"]')).toBeNull();
        const defaultRow = find(`[data-world-row="${DEFAULT_WORLD_ID}"]`);
        expect(defaultRow?.textContent).not.toContain('Current');
        expect(defaultRow?.querySelector('[data-action="edit-world"]')).toBeNull();
        expect(defaultRow?.querySelector('[data-action="delete-world"]')).toBeNull();
        const otherRow = find('[data-world-row="other-world"]');
        expect(otherRow?.querySelector('[data-action="edit-world"]')).not.toBeNull();
        expect(otherRow?.querySelector('[data-action="delete-world"]')).not.toBeNull();
        expect(find('[data-manage-worlds] [data-action="close-worlds"]')).toBeNull();
        expect(find('[data-manage-worlds]')?.textContent).toContain('A system defines');
    });

    it('makes a new world and duplicates one', async () => {
        await mountHome();
        await openManage();
        await click('[data-action="new-world"]');
        await click(`[data-world-row="${DEFAULT_WORLD_ID}"] [data-action="duplicate-world"]`);
        expect(rowNames()).toEqual(['Grimwild', 'Untitled World', 'Grimwild (copy)']);
    });

    it('imports a world file, and says why an invalid one was refused', async () => {
        const { worlds } = await mountHome();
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
    });

    it('Blank sheet opens the empty sheet, only for a system that has one', async () => {
        const { sheet: _sheet, ...plain } = OTHER;
        testStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER, { ...plain, id: 'plain-world', name: 'Plain' }]));
        await mountHome();
        await openManage();
        expect(find('[data-world-row="plain-world"] [data-action="blank-sheet"]')).toBeNull();
        const push = vi.spyOn(router, 'push');
        await click('[data-world-row="other-world"] [data-action="blank-sheet"]');
        expect(push).toHaveBeenCalledWith({ name: 'blank-sheet-page', params: { worldId: 'other-world' } });
        push.mockRestore();
    });

    it('Edit opens the designer for that world', async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        const { root } = await mountHome();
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
    });
});

describe('Deleting a world', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
    });

    const confirmModal = () => find('[data-delete-world]');

    it('confirms, then removes the world; cancel keeps it', async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        const { worlds } = await mountHome();
        await openManage();
        await click('[data-world-row="other-world"] [data-action="delete-world"]');
        expect(confirmModal()?.textContent).toContain('Delete Other World for good?');
        expect(find('[data-delete-world-characters]')).toBeNull();
        await click('[data-action="cancel-delete-world"]');
        expect(rowNames()).toEqual(['Grimwild', 'Other World']);
        await click('[data-world-row="other-world"] [data-action="delete-world"]');
        await click('[data-action="confirm-delete-world"]');
        expect(rowNames()).toEqual(['Grimwild']);
        expect(worlds.entries).toHaveLength(1);
    });

    it('says how many characters use the world, and keeps them', async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        const mine = (id: string) => ({ ...sampleCharacter(), id, worldId: 'other-world' });
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([mine('a'), mine('b')]));
        const { characters } = await mountHome();
        await openManage();
        await click('[data-world-row="other-world"] [data-action="delete-world"]');
        expect(find('[data-delete-world-characters]')?.textContent).toContain('2 characters were made in this system');
        await click('[data-action="confirm-delete-world"]');
        expect(rowNames()).toEqual(['Grimwild']);
        expect(characters.characters).toHaveLength(2);
    });

    it('keeps the characters readable after a reload, even when another character is saved after the delete', async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        const mine = { ...sampleCharacter(), id: 'a', worldId: 'other-world', worldSnapshot: {} };
        const theirs = { ...sampleCharacter(), id: 'b' };
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([mine, theirs]));
        const { characters, unmount } = await mountHome();
        await openManage();
        await click('[data-world-row="other-world"] [data-action="delete-world"]');
        await click('[data-action="confirm-delete-world"]');
        characters.select('b');
        characters.setField('identity.name', 'Edited');
        await nextTick();
        unmount();

        setActivePinia(createPinia());
        const reloaded = useCharacterStore();
        expect(reloaded.notice).toBeNull();
        expect(reloaded.characters).toHaveLength(2);
        expect(reloaded.worldOf(reloaded.characters.find((entry) => entry.id === 'a')!)?.name).toBe('Other World');
    });
});

describe('opening a character', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
    });

    it('opens a character of another library world straight in the editor, in its own world', async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([OTHER]));
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([{ ...sampleCharacter(), worldId: 'other-world' }]));
        const { root, characters, unmount } = await mountHome();
        openCard(root, 'Ilsa');
        await nextTick();
        expect(characters.character.id).toBe('sample-ilsa');
        expect(characters.world?.name).toBe('Other World');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toMatch(/^\/create\/step\//), {
            timeout: 10000
        });
        unmount();
    }, 15000);

    it('opens the character page when its world is no longer in the library', async () => {
        const parsed = parseWorld({ ...testWorld, id: 'gone-world' });
        if (!parsed.ok) throw new Error('bad world');
        const orphan = withSnapshot({ ...sampleCharacter(), worldId: 'gone-world' } as Character, parsed.value);
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([orphan]));
        const { root, characters, unmount } = await mountHome();
        expect(characters.characters).toHaveLength(1);
        openCard(root, 'Ilsa');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/sheet/sample-ilsa'), { timeout: 10000 });
        await vi.waitFor(() => expect(root.querySelector('[data-action="export"]')).not.toBeNull());
        expect(root.querySelector('[data-action="edit"]')).toBeNull();
        unmount();
    }, 15000);

    it('runs an empty world: the flow has only Done, and a world with problems shows a notice', async () => {
        const { root, worlds, characters, unmount } = await mountHome();
        const id = worlds.create();
        characters.startNew(id);
        await router.push('/create');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/create/step/step-1'), { timeout: 10000 });
        expect(root.querySelector('[data-world-problems]')).toBeNull();

        void worlds.saveWorld(id, { name: 'Broken', steps: [{ id: 'one', label: 'One', blocks: [{}] }] });
        await router.push('/create');
        await vi.waitFor(() => expect(root.querySelector('[data-world-problems]')?.textContent).toContain('inspector'));
        expect(worlds.worldById(id)?.steps).toEqual([{ id: 'one', label: 'One', blocks: [] }]);
        unmount();
    }, 15000);
});
