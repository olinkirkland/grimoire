import { testStorage } from '@/utils/test-storage';
import { router } from '@/router';
import { PageName } from '@/router/page-name';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { useCharacterStore } from '@/store/character-store';
import { encodeSharePayload } from '@/utils/share-link';
import { CHARACTERS_KEY } from '@/utils/storage-util';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick } from 'vue';
import { RouterView } from 'vue-router';
import { mountComponent } from '@/utils/mount-component-test-helper';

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

    it("shows a saved character's name, the sheet-later message, and Edit, Export and Share", async () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root } = await mountAt('/sheet/sample-ilsa');
        await vi.waitFor(() => expect(root.querySelector('[data-tbd]')).not.toBeNull(), { timeout: 5000 });
        expect(root.querySelector('[data-tbd] h1')?.textContent).toBe('Ilsa');
        expect(root.textContent).toContain('The character sheet is coming later.');
        for (const action of ['home', 'edit', 'export', 'share']) expect(button(root, action)).not.toBeNull();
        expect(button(root, 'print')).toBeNull();
        expect(button(root, 'save')).toBeNull();
    });

    it('Edit selects the character and opens the creation flow', async () => {
        testStorage.setItem(CHARACTERS_KEY, JSON.stringify([sampleCharacter()]));
        const { root, store } = await mountAt('/sheet/sample-ilsa');
        await vi.waitFor(() => expect(button(root, 'edit')).not.toBeNull(), { timeout: 5000 });
        button(root, 'edit')?.click();
        expect(store.character.id).toBe('sample-ilsa');
        await vi.waitFor(() => expect(router.currentRoute.value.path).toMatch(/^\/create/), { timeout: 5000 });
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
        await vi.waitFor(() => expect(root.querySelector('[data-tbd]')).not.toBeNull(), { timeout: 5000 });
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
