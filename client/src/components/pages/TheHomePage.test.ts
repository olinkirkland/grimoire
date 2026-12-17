import i18n from '@/i18n/locale';
import { router } from '@/router';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { CHARACTERS_KEY } from '@/utils/storage-util';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import { RouterView } from 'vue-router';

async function mountHome() {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    // Through a RouterView, so opening a character really lands on the create page and its resume.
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

    it('shows the title and one big New Character button when nothing is saved', async () => {
        const { root, store, unmount } = await mountHome();
        expect(root.querySelector('h1')?.textContent).toBe('Grimoire');
        expect(root.querySelector('.card-deck')).toBeNull();
        const buttons = root.querySelectorAll<HTMLButtonElement>('[data-action="new-character"]');
        expect(buttons).toHaveLength(1);
        expect(buttons[0].classList.contains('btn--xl')).toBe(true);
        expect(buttons[0].textContent).toContain('New Character');
        expect(root.querySelector('[data-action="load"]')).not.toBeNull();

        buttons[0].click();
        expect(store.character.fields).toEqual({});
        // A new character starts at the first page
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/create/step/heritage'), {
            timeout: 10000
        });
        unmount();
    }, 15000);

    it('lists saved characters with New Character and Load Character buttons below', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, unmount } = await mountHome();
        expect(root.querySelector('.character-card h2')?.textContent).toBe('Ilsa');
        expect(root.querySelector('.new-card')).toBeNull();
        const newButton = root.querySelector<HTMLButtonElement>('[data-action="new-character"]');
        const load = root.querySelector<HTMLButtonElement>('[data-action="load"]');
        expect(newButton?.classList.contains('btn--xl')).toBe(false);
        expect(newButton?.parentElement).toBe(load?.parentElement);
        expect(load?.textContent).toContain('Load Character');
        expect(load?.querySelector('.fa-folder-open')).not.toBeNull();
        unmount();
    });

    it('opens a character in the editor at the page it was last on', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, store, unmount } = await mountHome();
        store.rememberPage('sample-ilsa', { kind: 'step', id: 'personality' });
        root.querySelector<HTMLButtonElement>('.character-card button.open')?.click();
        expect(store.character.id).toBe('sample-ilsa');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/create/step/personality'), {
            timeout: 10000
        });
        unmount();
    }, 15000);

    it('starts a fresh character from the New Character button', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, store, unmount } = await mountHome();
        store.select('sample-ilsa');
        root.querySelector<HTMLButtonElement>('[data-action="new-character"]')?.click();
        expect(store.character.fields).toEqual({});
        expect(store.characters).toHaveLength(1);
        // A new character starts at the first page
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/create/step/heritage'), {
            timeout: 10000
        });
        unmount();
    }, 15000);

    it('loads a character file, giving a duplicate a new id, and opens its sheet', async () => {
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
