import { testStorage } from '@/test/test-storage';
import { router } from '@/router';
import { PageName } from '@/router/page-name';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { encodeSharePayload } from '@/utils/character/share-link';
import { withSnapshot } from '@/utils/character/character-io';
import { CHARACTERS_KEY, WORLDS_KEY } from '@/utils/storage/storage-util';
import testWorld from '@/worlds/test-world.json';
import { parseWorld } from '@/schema';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';
import { mountComponent } from '@/test/mount-component-test-helper';

async function mountAt(path: string) {
    const { root } = mountComponent(() => h(RouterView), { pinia: true, router });
    await router.push(path);
    await nextTick();
    return { root, store: useCharacterStore() };
}

const button = (root: HTMLElement, action: string) =>
    root.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);

describe('TheSheetPage', () => {
    beforeEach(() => localStorage.clear());

    it('names its routes', () => {
        expect(router.resolve('/sheet/abc').name).toBe(PageName.SHEET);
        expect(router.resolve('/sheet/abc').params.characterId).toBe('abc');
        expect(router.resolve('/sheet/shared#xyz').name).toBe(PageName.SHARED_SHEET);
    });

    it("shows a saved character's filled-in sheet, and Edit, Export and Share", async () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root } = await mountAt('/sheet/sample-ilsa');
        await vi.waitFor(() => expect(root.querySelector('[data-sheet-page]')).not.toBeNull(), { timeout: 5000 });
        expect(root.querySelector('[data-sheet-box="answer"]')?.textContent).toContain('Ilsa');
        expect(root.querySelector('[data-no-sheet]')).toBeNull();
        for (const action of ['home', 'edit', 'export', 'share']) expect(button(root, action)).not.toBeNull();
        expect(button(root, 'print')).not.toBeNull();
        expect(root.querySelector('[data-sheet-paper="letter"]')).not.toBeNull();
        expect(button(root, 'save')).toBeNull();
    });

    it('says so when the system has no sheet, and keeps the actions', async () => {
        const { sheet: _sheet, ...world } = testWorld;
        testStorage.setItem(WORLDS_KEY, JSON.stringify([{ ...world, id: 'plain' }]));
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([{ ...sampleCharacter(), worldId: 'plain' }]));
        const { root } = await mountAt('/sheet/sample-ilsa');
        await vi.waitFor(() => expect(root.querySelector('[data-no-sheet]')).not.toBeNull(), { timeout: 5000 });
        expect(root.querySelector('[data-no-sheet] h1')?.textContent).toBe('Ilsa');
        expect(root.textContent).toContain('This system has no sheet yet');
        expect(root.querySelector('[data-sheet]')).toBeNull();
        for (const action of ['home', 'edit', 'export', 'share']) expect(button(root, action)).not.toBeNull();
    });

    it("says a shared character's sheet needs its system, when the library doesn't have it", async () => {
        const world = parseWorld({ ...testWorld, id: 'elsewhere' });
        if (!world.ok) throw new Error('invalid world');
        const character = withSnapshot({ ...sampleCharacter(), schemaVersion: 1, worldId: 'elsewhere' }, world.value);
        const { root } = await mountAt(`/sheet/shared#${await encodeSharePayload(character)}`);
        await vi.waitFor(() => expect(root.querySelector('[data-no-sheet]')).not.toBeNull(), { timeout: 5000 });
        expect(root.textContent).toContain('only be shown when the system is in your library');
        expect(root.textContent).not.toContain('This system has no sheet yet');
    });

    it('Edit selects the character and opens the creation flow', async () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, store } = await mountAt('/sheet/sample-ilsa');
        await vi.waitFor(() => expect(button(root, 'edit')).not.toBeNull(), { timeout: 5000 });
        button(root, 'edit')?.click();
        expect(store.character.id).toBe('sample-ilsa');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toMatch(/^\/create/), { timeout: 5000 });
    });

    it('prints through the browser, on the chosen paper', async () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root } = await mountAt('/sheet/sample-ilsa');
        await vi.waitFor(() => expect(button(root, 'print')).not.toBeNull(), { timeout: 5000 });
        const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
        button(root, 'print')?.click();
        expect(print).toHaveBeenCalledOnce();
        print.mockRestore();
        expect(document.head.querySelector('style[data-sheet-print-pages]')?.textContent).toContain(
            'sheet-a4-landscape'
        );
    });

    it("shows a system's blank sheet, which can be printed but not shared", async () => {
        testStorage.setItem(WORLDS_KEY, JSON.stringify([{ ...testWorld, id: 'with-sheet' }]));
        const { root } = await mountAt('/sheet/blank/with-sheet');
        await vi.waitFor(() => expect(root.querySelector('[data-sheet-page]')).not.toBeNull(), { timeout: 5000 });
        expect(button(root, 'print')).not.toBeNull();
        for (const action of ['edit', 'save', 'export', 'share']) expect(button(root, action)).toBeNull();
    });

    it('says so for a blank sheet of an unknown system, and of one without a sheet', async () => {
        const { root } = await mountAt('/sheet/blank/nowhere');
        await vi.waitFor(() => expect(root.querySelector('[data-missing]')).not.toBeNull(), { timeout: 5000 });
        const { sheet: _sheet, ...world } = testWorld;
        testStorage.setItem(WORLDS_KEY, JSON.stringify([{ ...world, id: 'plain' }]));
        const next = await mountAt('/sheet/blank/plain');
        await vi.waitFor(() => expect(next.root.querySelector('[data-no-sheet]')).not.toBeNull(), { timeout: 5000 });
        expect(button(next.root, 'print')).toBeNull();
    });

    it('says so for an unknown id and links home', async () => {
        const { root } = await mountAt('/sheet/nobody');
        await vi.waitFor(() => expect(root.querySelector('[data-missing]')).not.toBeNull(), { timeout: 5000 });
        expect(root.textContent).toContain("There's no saved character here");
        expect(root.querySelector('[data-missing] a')?.getAttribute('href')).toBe('/grimoire/');
    });

    it('shows a shared character read-only and saves it on request', async () => {
        const payload = await encodeSharePayload(sampleCharacter());
        const { root, store } = await mountAt(`/sheet/shared#${payload}`);
        await vi.waitFor(() => expect(root.querySelector('[data-sheet-page]')).not.toBeNull(), { timeout: 5000 });
        expect(root.querySelector('[data-sheet-box="answer"]')?.textContent).toContain('Ilsa');
        expect(root.textContent).toContain('A shared character, read-only.');
        expect(button(root, 'edit')).toBeNull();
        expect(store.characters).toHaveLength(0);

        button(root, 'save')?.click();
        expect(store.characters).toHaveLength(1);
        await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/sheet/sample-ilsa'), { timeout: 5000 });
    });

    it('says a broken share link is broken', async () => {
        const { root } = await mountAt('/sheet/shared#not-a-real-payload');
        await vi.waitFor(() => expect(root.textContent).toContain('This share link is broken'), { timeout: 5000 });
    });
});
