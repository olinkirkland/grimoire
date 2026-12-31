import type { TextFieldBlock } from '@/blocks/text-field';
import { useCharacterStore } from '@/store/character-store';
import { useNameGeneratorStore } from '@/store/name-generator-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import TextFieldView from './TextFieldView.vue';
import { mountComponent } from '@/test/mount-component-test-helper';

let root: HTMLElement;

/** The default world's character Name block (a Markov Suggestion), or a changed copy of it. */
function nameBlock(): TextFieldBlock {
    const world = useWorldStore().worldById(DEFAULT_WORLD_ID);
    const block = world?.steps
        .flatMap((step) => step.blocks)
        .find((candidate) => 'bind' in candidate && candidate.bind === 'identity.name');
    if (block?.type !== 'text-field' || block.suggestion?.type !== 'markov') throw new Error('fixture changed');
    return structuredClone(block);
}

let pinia: ReturnType<typeof createPinia>;

function mount(block: TextFieldBlock) {
    useCharacterStore().startNew(DEFAULT_WORLD_ID);
    ({ root } = mountComponent(() => h(TextFieldView, { block }), { pinia }));
}

const name = () => useCharacterStore().character.fields['identity.name'];
const button = (action: string) => root.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);
const box = (id: string) => root.querySelector<HTMLInputElement>(`[data-field="markov-${id}"]`);

async function toggle(id: string, checked: boolean) {
    const input = box(id);
    if (!input) throw new Error(`no checkbox for ${id}`);
    input.checked = checked;
    input.dispatchEvent(new Event('change'));
    await nextTick();
}

describe('MarkovSuggestionView', () => {
    beforeEach(() => {
        localStorage.clear();
        pinia = createPinia();
        setActivePinia(pinia);
    });

    it('shows the badge, instructions and one checkbox per list, ticked as the designer set', () => {
        const block = nameBlock();
        mount(block);
        const frame = root.querySelector('[data-suggestion]');
        expect(frame?.textContent).toContain('Name Generator');
        expect(frame?.querySelector('[data-suggestion-text] em')?.textContent).toBe('This does not use generative AI.');
        expect(root.querySelector('[data-suggestion-links]')).toBeNull();
        const suggestion = block.suggestion?.type === 'markov' ? block.suggestion : null;
        for (const id of suggestion?.lists ?? []) expect(box(id)?.checked).toBe(suggestion?.ticked?.includes(id));
        expect(frame?.textContent).toContain('Dwarven');
    });

    it('falls back to the default badge and instructions', () => {
        const block = nameBlock();
        if (block.suggestion?.type !== 'markov') throw new Error('fixture changed');
        delete block.suggestion.badge;
        delete block.suggestion.text;
        mount(block);
        expect(root.querySelector('[data-suggestion]')?.textContent).toContain('Name Generator');
        expect(root.querySelector('[data-suggestion-text]')?.textContent).toContain('markov chains');
    });

    it('fills in variables in the instructions, which look like a Text block', async () => {
        const block = nameBlock();
        if (block.suggestion?.type !== 'markov') throw new Error('fixture changed');
        block.suggestion.text = 'Of {{heritage.name}}';
        mount(block);
        const text = root.querySelector('[data-suggestion-text]');
        expect(text?.classList.contains('secondary')).toBe(false);
        expect(text?.textContent).toBe('Of …');
        useCharacterStore().setField('heritage.name', 'Elf');
        await nextTick();
        expect(text?.textContent).toBe('Of Elf');
    });

    it('rolls one name from the ticked lists into the field', async () => {
        const block = nameBlock();
        if (block.suggestion?.type !== 'markov') throw new Error('fixture changed');
        block.suggestion.ticked = ['names.dwarven'];
        mount(block);
        button('roll')?.click();
        await nextTick();
        const world = useWorldStore().worldById(DEFAULT_WORLD_ID);
        expect(world?.lists['names.dwarven']?.items).toContain(name());
    });

    it('generates a new name from the ticked lists into the field', async () => {
        const block = nameBlock();
        if (block.suggestion?.type !== 'markov') throw new Error('fixture changed');
        block.suggestion.ticked = ['names.fae'];
        mount(block);
        button('generate')?.click();
        await nextTick();
        expect(typeof name()).toBe('string');
        expect((name() as string).length).toBeGreaterThanOrEqual(3);
    });

    it('disables both buttons with nothing ticked, and keeps the ticks in the store', async () => {
        const block = nameBlock();
        if (block.suggestion?.type !== 'markov') throw new Error('fixture changed');
        block.suggestion.ticked = ['names.fae'];
        mount(block);
        expect(button('generate')?.disabled).toBe(false);
        await toggle('names.fae', false);
        expect(button('generate')?.disabled).toBe(true);
        expect(button('roll')?.disabled).toBe(true);
        expect(useNameGeneratorStore().ticked['identity.name']).toEqual([]);
        await toggle('names.orcish', true);
        expect(button('roll')?.disabled).toBe(false);
        expect(useNameGeneratorStore().ticked['identity.name']).toEqual(['names.orcish']);
        expect(name()).toBeUndefined();
    });
});
