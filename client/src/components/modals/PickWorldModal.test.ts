import App from '@/App.vue';
import { testStorage } from '@/utils/test-storage';
import i18n from '@/i18n/locale';
import { router } from '@/router';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID } from '@/store/world-store';
import { CHARACTERS_KEY, WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';

const WOODS = { ...testWorld, id: 'woods', name: 'The Woods', description: 'Deep and green.', theme: 'woodland' };
const BROKEN = { ...testWorld, id: 'broken', name: 'Broken', steps: [{ id: 'one', label: 'One', blocks: [{}] }] };

async function mountApp(path = '/') {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const app = createApp(App);
    app.use(i18n);
    app.use(pinia);
    app.use(router);
    app.mount(root);
    await router.push(path);
    await nextTick();
    const unmount = () => {
        app.unmount();
        root.remove();
    };
    return { root, unmount, characters: useCharacterStore() };
}

/** Modals are teleported to the body. */
const find = (selector: string) => document.body.querySelector<HTMLElement>(selector);

async function newCharacter(root: HTMLElement) {
    root.querySelector<HTMLButtonElement>('[data-action="new-character"]')?.click();
    await nextTick();
}

async function waitForCreate() {
    await vi.waitFor(() => expect(router.currentRoute.value.path).toMatch(/^\/create\/step\//), { timeout: 10000 });
    await nextTick();
}

describe('the world picker', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
    });

    it('is skipped when only the default world exists: the character starts there at once', async () => {
        const { root, characters, unmount } = await mountApp();
        await newCharacter(root);
        expect(find('[data-pick-world]')).toBeNull();
        expect(characters.character.worldId).toBe(DEFAULT_WORLD_ID);
        await waitForCreate();
        unmount();
    }, 15000);

    it('shows every library world as a card; one with problems is disabled with the reason', async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WOODS, BROKEN]));
        const { root, unmount } = await mountApp();
        await newCharacter(root);
        expect(find('[data-pick-world]')).not.toBeNull();
        const names = Array.from(document.body.querySelectorAll('[data-pick-name]')).map((name) => name.textContent);
        expect(names).toEqual(['Grimwild', 'The Woods', 'Broken']);
        expect(find('[data-pick-row="woods"]')?.textContent).toContain('Deep and green.');
        expect(find('[data-pick-row="woods"] [data-pick-reason]')).toBeNull();

        const broken = find('[data-pick-row="broken"]');
        expect(broken?.dataset.disabled).toBe('true');
        expect(broken?.querySelector('[data-pick-reason]')?.textContent).toContain("Can't be used yet");
        expect(broken?.tagName).toBe('BUTTON');
        expect((broken as HTMLButtonElement).disabled).toBe(true);
        expect(document.body.querySelector('[data-action="pick-world"]')).toBeNull();
        broken?.click();
        await nextTick();
        expect(find('[data-pick-world]')).not.toBeNull();
        expect(router.currentRoute.value.path).toBe('/');
        unmount();
    });

    it('starts the character in the world picked', async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WOODS]));
        const { root, characters, unmount } = await mountApp();
        await newCharacter(root);
        find('[data-pick-row="woods"]')?.click();
        await nextTick();
        expect(find('[data-pick-world]')).toBeNull();
        expect(characters.character.worldId).toBe('woods');
        expect(characters.character.fields).toEqual({});
        await waitForCreate();
        unmount();
    }, 15000);
});

describe('world themes', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
    });

    it("keeps Home in Grimwild Light and shows the character's world theme on the creation page", async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WOODS]));
        const { root, characters, unmount } = await mountApp();
        expect(document.documentElement.dataset.theme).toBe('grimwild-light');
        expect(root.querySelector('[data-theme]')).toBeNull();

        characters.startNew('woods');
        await router.push('/create');
        await waitForCreate();
        await vi.waitFor(() => expect(root.querySelector('main.create')?.getAttribute('data-theme')).toBe('woodland'));
        expect(document.documentElement.dataset.theme).toBe('grimwild-light');

        characters.startNew(DEFAULT_WORLD_ID);
        await nextTick();
        expect(root.querySelector('main.create')?.getAttribute('data-theme')).toBe('grimwild-light');
        unmount();
    }, 15000);

    it("shows the character's world theme on its sheet", async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([WOODS]));
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([{ ...sampleCharacter(), worldId: 'woods' }]));
        const { root, unmount } = await mountApp('/sheet/sample-ilsa');
        await vi.waitFor(
            () => expect(root.querySelector('main.sheet-page')?.getAttribute('data-theme')).toBe('woodland'),
            {
                timeout: 10000
            }
        );
        expect(document.documentElement.dataset.theme).toBe('grimwild-light');
        unmount();
    }, 15000);
});
