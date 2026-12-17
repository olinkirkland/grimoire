import i18n from '@/i18n/locale';
import { router } from '@/router';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { CHARACTERS_KEY } from '@/utils/storage-util';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import TheHomePage from './TheHomePage.vue';

async function mountHome() {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const app = createApp(TheHomePage);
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
    return { root, unmount, store: useCharacterStore() };
}

async function importFile(root: HTMLElement, text: string) {
    const input = root.querySelector<HTMLInputElement>('[data-import-input]');
    if (!input) throw new Error('no import input');
    const file = new File([text], 'ilsa.grimoire.json', { type: 'application/json' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await nextTick();
}

describe('TheHomePage', () => {
    beforeEach(() => localStorage.clear());

    it('shows the title and only the New Character card when nothing is saved', async () => {
        const { root, unmount } = await mountHome();
        expect(root.querySelector('h1')?.textContent).toBe('Grimoire');
        expect(root.querySelectorAll('.character-card')).toHaveLength(0);
        expect(root.querySelector('.new-card')).not.toBeNull();
        unmount();
    });

    it('lists saved characters and opens one on its sheet', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, unmount } = await mountHome();
        const card = root.querySelector('.character-card');
        expect(card?.querySelector('h2')?.textContent).toBe('Ilsa');
        expect(card?.textContent).toContain('Open Sheet');

        card?.querySelector<HTMLButtonElement>('.mt-auto button')?.click();
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/sheet/sample-ilsa'), { timeout: 5000 });
        unmount();
    });

    it('starts a fresh character from the New Character card', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, store, unmount } = await mountHome();
        store.select('sample-ilsa');
        root.querySelector<HTMLButtonElement>('.new-card button')?.click();
        expect(store.character.fields).toEqual({});
        expect(store.characters).toHaveLength(1);
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/create'), { timeout: 5000 });
        unmount();
    });

    it('imports a character file, giving a duplicate a new id, and opens its sheet', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, store, unmount } = await mountHome();
        await importFile(root, JSON.stringify(sampleCharacter()));
        await vi.waitFor(() => expect(store.characters).toHaveLength(2));
        const added = store.characters[1];
        expect(added?.id).not.toBe('sample-ilsa');
        expect(added?.fields['identity.name']).toBe('Ilsa');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe(`/sheet/${added?.id}`), { timeout: 5000 });
        unmount();
    });

    it.each([
        ['bad JSON', '{ not json', "isn't valid JSON"],
        ['the wrong shape', JSON.stringify({ hello: 'world' }), "isn't a Grimoire character"],
        [
            'invalid answers',
            JSON.stringify({ ...sampleCharacter(), fields: { path: 'bard' } }),
            "doesn't match its world"
        ]
    ])('rejects an import with %s and says why', async (_, text, message) => {
        const { root, store, unmount } = await mountHome();
        await importFile(root, text);
        await vi.waitFor(() => expect(root.querySelector('[data-import-error]')?.textContent).toContain(message));
        expect(store.characters).toHaveLength(0);
        unmount();
    });

    it('deletes a character only after confirming', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, store, unmount } = await mountHome();
        root.querySelector<HTMLButtonElement>('.trash')?.click();
        await nextTick();
        expect(store.characters).toHaveLength(1);
        expect(root.textContent).toContain('Delete Ilsa for good?');

        const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('.confirm button'));
        buttons.find((button) => button.textContent?.includes('Delete'))?.click();
        await nextTick();
        expect(store.characters).toHaveLength(0);
        expect(root.querySelectorAll('.character-card')).toHaveLength(0);
        unmount();
    });
});
