import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import type { Character } from '@/schema';
import { memoryBackend } from '@/utils/idb';
import { createPinia } from 'pinia';
import { expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

const shared = memoryBackend();

async function openTab() {
    vi.resetModules();
    const storage = await import('@/utils/storage-util');
    const { useCharacterStore } = await import('./character-store');
    storage.setStorageBackend(shared);
    await storage.loadStorage();
    const characters = useCharacterStore(createPinia());
    return { characters, settle: async () => (await nextTick(), storage.flushStorage()) };
}

const sample = (id: string): Character => ({ ...(sampleCharacter() as Character), id });

it('keeps what both tabs did', async () => {
    const seed = await openTab();
    seed.characters.add(sample('old'));
    await seed.settle();
    const a = await openTab();
    const b = await openTab();
    a.characters.add(sample('new'));
    await a.settle();
    b.characters.select('old');
    b.characters.setField('identity.name', 'Edited');
    await b.settle();
    const fresh = await openTab();
    expect(fresh.characters.characters.map((c) => [c.id, c.fields['identity.name']])).toEqual([
        ['old', 'Edited'],
        ['new', sampleCharacter().fields['identity.name']]
    ]);
});
