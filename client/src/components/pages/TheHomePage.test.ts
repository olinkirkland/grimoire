import i18n from '@/i18n/locale';
import { router } from '@/router';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { CHARACTERS_KEY, HOME_SORT_KEY, WORLDS_KEY } from '@/utils/storage-util';
import testWorld from '@/worlds/test-world.json';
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

async function importFile(root: HTMLElement, text: string, selector = '[data-import-input]') {
    const input = root.querySelector<HTMLInputElement>(selector);
    if (!input) throw new Error('no import input');
    const file = new File([text], 'upload.json', { type: 'application/json' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await nextTick();
}

const ago = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
const character = (id: string, name: string, editedAt?: string) => ({
    ...sampleCharacter(),
    id,
    fields: { ...sampleCharacter().fields, 'identity.name': name },
    ...(editedAt ? { editedAt } : {})
});
const cardNames = (root: HTMLElement) =>
    Array.from(root.querySelectorAll('.character-card [data-card-name]')).map((name) => name.textContent);

describe('TheHomePage', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '';
    });

    it('has the logo, tagline, Manage Worlds and Settings in the header, and no world panel', async () => {
        const { root, unmount } = await mountHome();
        const header = root.querySelector('[data-home-header]');
        expect(header?.querySelector('h1')?.textContent).toBe('Grimoire');
        expect(header?.textContent).toContain('A Character Keeper for Grimwild');
        expect(header?.querySelector('[data-action="manage-worlds"]')).not.toBeNull();
        expect(header?.querySelector('[data-action="open-settings"]')).not.toBeNull();
        expect(root.querySelectorAll('[data-action="open-settings"]')).toHaveLength(1);
        expect(root.querySelector('[data-world-panel]')).toBeNull();
        unmount();
    });

    it('with no characters shows Getting Started and the three start buttons, without Continue or the grid', async () => {
        const { root, store, unmount } = await mountHome();
        const panel = root.querySelector('[data-quick-actions]');
        expect(panel?.querySelector('h2')?.textContent).toBe('Getting Started');
        expect(panel?.querySelector('[data-continue-row]')).toBeNull();
        expect(panel?.querySelector('hr')).toBeNull();
        expect(root.querySelector('[data-character-grid]')).toBeNull();
        const newButton = panel?.querySelector<HTMLButtonElement>('[data-action="new-character"]');
        expect(newButton?.classList.contains('btn--primary')).toBe(true);
        expect(panel?.querySelector('[data-action="load"]')?.textContent).toContain('Import Character');
        expect(panel?.querySelector('[data-action="import-world"]')?.textContent).toContain('Import World');

        newButton?.click();
        expect(store.character.fields).toEqual({});
        // A new character starts at the first page
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/create/step/heritage'), {
            timeout: 10000
        });
        unmount();
    }, 15000);

    it('with characters offers to continue the last edited one, then a rule, then the start buttons', async () => {
        localStorage.setItem(
            CHARACTERS_KEY,
            JSON.stringify([
                character('old', 'Bram', ago(5)),
                character('new', 'Corin', ago(2)),
                character('x', 'Aldo')
            ])
        );
        const { root, unmount } = await mountHome();
        const panel = root.querySelector('[data-quick-actions]');
        expect(panel?.querySelector('h2')).toBeNull();
        expect(panel?.querySelector('[data-continue-name]')?.textContent).toBe('Corin (Wizard)');
        expect(panel?.querySelector('[data-continue-meta]')?.textContent).toBe('Grimwild · Last edited 2 days ago');
        expect(panel?.querySelector('[data-continue-row] ~ hr ~ div [data-action="new-character"]')).not.toBeNull();
        expect(panel?.querySelectorAll('[data-continue-row] button')).toHaveLength(1);
        unmount();
    });

    it.each([
        ['the row', '[data-continue-row]'],
        ['its Continue button', '[data-action="continue"]']
    ])(
        'continues the character at the page it was last on from %s',
        async (_, selector) => {
            localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
            const { root, store, unmount } = await mountHome();
            store.rememberPage('sample-ilsa', { kind: 'step', id: 'personality' });
            const push = vi.spyOn(router, 'push');
            root.querySelector<HTMLElement>(selector)?.click();
            expect(push).toHaveBeenCalledTimes(1);
            push.mockRestore();
            expect(store.character.id).toBe('sample-ilsa');
            await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/create/step/personality'), {
                timeout: 10000
            });
            unmount();
        },
        15000
    );

    it('shows each character as one card button with its world and when it was last edited', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([character('a', 'Ilsa', ago(2)), character('b', 'Vera')]));
        const { root, unmount } = await mountHome();
        expect(root.querySelector('[data-characters-heading]')?.textContent?.trim()).toBe('Your Characters (2)');
        const cards = root.querySelectorAll<HTMLButtonElement>('button.character-card');
        expect(cards).toHaveLength(2);
        expect(cards[0].querySelector('[data-card-world]')?.textContent).toBe('Grimwild');
        expect(cards[0].querySelector('[data-card-edited]')?.textContent).toBe('Last edited 2 days ago');
        expect(cards[1].querySelector('[data-card-edited]')).toBeNull();
        // No delete or edit buttons on the cards
        expect(root.querySelectorAll('.character-card button')).toHaveLength(0);
        expect(root.querySelector('.trash')).toBeNull();
        unmount();
    });

    it('opens a character in the editor at the page it was last on from its card', async () => {
        localStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, store, unmount } = await mountHome();
        store.rememberPage('sample-ilsa', { kind: 'step', id: 'personality' });
        root.querySelector<HTMLButtonElement>('button.character-card')?.click();
        expect(store.character.id).toBe('sample-ilsa');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/create/step/personality'), {
            timeout: 10000
        });
        unmount();
    }, 15000);

    it('sorts by last modified by default, switches to A–Z, and remembers the choice', async () => {
        localStorage.setItem(
            CHARACTERS_KEY,
            JSON.stringify([character('a', 'Bram'), character('b', 'Vera', ago(1)), character('c', 'Aldo', ago(3))])
        );
        const first = await mountHome();
        expect(cardNames(first.root)).toEqual(['Vera', 'Aldo', 'Bram']);
        const select = first.root.querySelector<HTMLSelectElement>('select[data-field="home-sort"]');
        expect(select?.value).toBe('edited');
        expect(Array.from(select?.options ?? []).map((option) => option.textContent)).toEqual(['Last modified', 'A–Z']);
        if (!select) throw new Error('no sort select');
        select.value = 'name';
        select.dispatchEvent(new Event('change'));
        await nextTick();
        expect(cardNames(first.root)).toEqual(['Aldo', 'Bram', 'Vera']);
        expect(localStorage.getItem(HOME_SORT_KEY)).toBe('name');
        first.unmount();

        const second = await mountHome();
        expect(second.root.querySelector<HTMLSelectElement>('select[data-field="home-sort"]')?.value).toBe('name');
        expect(cardNames(second.root)).toEqual(['Aldo', 'Bram', 'Vera']);
        second.unmount();
    });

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

    it('imports a world from Import World, and says why an invalid one was refused', async () => {
        const { root, unmount } = await mountHome();
        const worlds = useWorldStore();
        const input = '[data-home-world-import-input]';
        await importFile(root, JSON.stringify({ ...testWorld, id: 'bad', paths: 'none' }), input);
        await vi.waitFor(() =>
            expect(root.querySelector('[data-home-world-import-error]')?.textContent).toContain('paths')
        );
        expect(worlds.entries).toHaveLength(1);
        await importFile(root, JSON.stringify({ ...testWorld, id: 'other', name: 'Other World' }), input);
        await vi.waitFor(() => expect(worlds.entries.map((entry) => entry.name)).toContain('Other World'));
        expect(root.querySelector('[data-home-world-import-error]')).toBeNull();
        expect(JSON.parse(localStorage.getItem(WORLDS_KEY) ?? '[]')).toHaveLength(1);
        unmount();
    });

    it('opens Manage Worlds from the header', async () => {
        const { root, unmount } = await mountHome();
        root.querySelector<HTMLButtonElement>('[data-action="manage-worlds"]')?.click();
        await nextTick();
        expect(document.body.querySelector('[data-manage-worlds]')).not.toBeNull();
        unmount();
    });

    it('opens the app Settings modal from its button', async () => {
        const { root, unmount } = await mountHome();
        expect(document.body.querySelector('[data-app-settings]')).toBeNull();
        root.querySelector<HTMLButtonElement>('[data-action="open-settings"]')?.click();
        await nextTick();
        expect(document.body.querySelector('[data-app-settings] [data-storage-usage]')).not.toBeNull();
        document.body.querySelector<HTMLButtonElement>('[data-action="close-settings"]')?.click();
        await nextTick();
        await vi.waitFor(() => expect(document.body.querySelector('[data-app-settings]')).toBeNull());
        unmount();
    });
});
