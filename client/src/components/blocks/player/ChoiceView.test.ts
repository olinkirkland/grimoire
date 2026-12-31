import type { ChoiceBlock } from '@/blocks/choice';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import ChoiceView from './ChoiceView.vue';
import TextFieldView from './TextFieldView.vue';
import { freshPinia, mountComponent } from '@/test/mount-component-test-helper';

let root: HTMLElement;

function mount(predicate: (block: ChoiceBlock) => boolean) {
    const pinia = freshPinia();
    const world = useWorldStore().worldById(DEFAULT_WORLD_ID);
    const block = [...(world?.steps ?? []), ...(world?.talents ?? [])]
        .flatMap((owner) => owner.blocks ?? [])
        .find((candidate): candidate is ChoiceBlock => candidate.type === 'choice' && predicate(candidate));
    if (!block) throw new Error('fixture changed');
    ({ root } = mountComponent(() => h(ChoiceView, { block }), { pinia }));
    return block;
}

describe('ChoiceView', () => {
    beforeEach(() => localStorage.clear());

    it('lays short options in 4 columns of tiles and long ones in 2', () => {
        mount(() => true);
        const list = root.querySelector('.choice__options');
        expect(
            list?.classList.contains('choice__options--short') || list?.classList.contains('choice__options--long')
        ).toBe(true);
        expect(root.querySelectorAll('.choice__cell').length).toBe(root.querySelectorAll('.toggle-card').length);
    });

    it('shows the options as rows of one box in the List design', async () => {
        const block = mount((candidate) => candidate.source === 'lists.story.backgrounds');
        expect(root.querySelector('.choice__options--long')).not.toBeNull();
        expect(root.querySelector('.choice__options--list')).toBeNull();
        const count = root.querySelectorAll('.toggle-card').length;

        const list = mountComponent(() => h(ChoiceView, { block: { ...block, design: 'list' } }), {
            pinia: freshPinia()
        }).root;
        expect(list.querySelector('.choice__options--list.panel')).not.toBeNull();
        expect(list.querySelector('.choice__options--long, .choice__options--short')).toBeNull();
        const rows = [...list.querySelectorAll<HTMLElement>('.toggle-card')];
        expect(rows).toHaveLength(count);
        rows[0].click();
        await nextTick();
        expect(rows[0].getAttribute('aria-pressed')).toBe('true');
    });

    it('marks the chosen cell and fades the rest at the pick limit', async () => {
        const block = mount((candidate) => candidate.pick === 1);
        const cards = () => [...root.querySelectorAll<HTMLElement>('.toggle-card')];
        expect(cards().some((card) => card.classList.contains('dimmed'))).toBe(false);
        cards()[0].click();
        await nextTick();
        expect(useCharacterStore().character.fields[block.bind]).toBeTruthy();
        expect(cards()[0].classList.contains('selected')).toBe(true);
        expect(cards()[0].getAttribute('aria-pressed')).toBe('true');
        expect(cards()[0].classList.contains('dimmed')).toBe(false);
        for (const card of cards().slice(1)) expect(card.classList.contains('dimmed')).toBe(true);
        cards()[0].click();
        await nextTick();
        expect(cards().some((card) => card.classList.contains('dimmed'))).toBe(false);
    });

    it('offers Backgrounds from their list with text, and a pick writes the payload wises', async () => {
        mount((candidate) => candidate.source === 'lists.story.backgrounds');
        const cards = () => [...root.querySelectorAll<HTMLElement>('.toggle-card')];
        expect(cards().length).toBe(
            useWorldStore().worldById(DEFAULT_WORLD_ID)?.lists['story.backgrounds']?.items.length
        );
        cards()[0].click();
        await nextTick();
        const wises = () => useCharacterStore().character.fields['background.wises'];
        const payloadOf = (index: number) => {
            const item = useWorldStore().worldById(DEFAULT_WORLD_ID)?.lists['story.backgrounds']?.items[index];
            return typeof item === 'string' ? undefined : item?.payload;
        };
        expect(wises()).toEqual(payloadOf(0));
        // Another background replaces the wises the first one filled in.
        cards()[1].click();
        await nextTick();
        expect(wises()).toEqual(payloadOf(1));
    });

    it('offers Magic schools from their list with their description', () => {
        mount((candidate) => candidate.source === 'lists.magic.schools');
        const schools = useWorldStore().worldById(DEFAULT_WORLD_ID)?.lists['magic.schools']?.items ?? [];
        expect(root.querySelectorAll('.toggle-card').length).toBe(schools.length);
        const first = schools[0];
        if (typeof first === 'string' || !first?.description) throw new Error('fixture changed');
        expect(root.textContent).toContain(first.label);
    });

    it('shares its answer with a Text Input on the same bind', async () => {
        const pinia = freshPinia();
        const world = useWorldStore().worldById(DEFAULT_WORLD_ID);
        const blocks = world?.steps.find((step) => step.id === 'background')?.blocks ?? [];
        const choice = blocks.find((block) => block.type === 'choice');
        const text = blocks.find((block) => block.type === 'text-field');
        const [first] = world?.lists['story.backgrounds']?.items ?? [];
        if (!choice || !text || !first || typeof first === 'string') throw new Error('fixture changed');
        ({ root } = mountComponent(() => [h(ChoiceView, { block: choice }), h(TextFieldView, { block: text })], {
            pinia
        }));
        const { fields } = useCharacterStore().character;
        const input = root.querySelector('input') as HTMLInputElement;
        const type = async (value: string) => {
            input.value = value;
            input.dispatchEvent(new Event('input'));
            await nextTick();
        };
        const count = (selector: string) => root.querySelectorAll(`.toggle-card${selector}`).length;

        root.querySelector<HTMLElement>('.toggle-card')?.click();
        await nextTick();
        expect(input.value).toBe(first.label);

        // Typing deselects the option and leaves the wises it filled in.
        await type('Lamplighter');
        expect(fields.background).toBe('Lamplighter');
        expect(count('.selected') + count('.dimmed')).toBe(0);
        expect(fields['background.wises']).toEqual(first.payload);

        await type(first.label);
        expect(fields.background).toBe(first.id);
        expect(count('.selected')).toBe(1);

        // An option's id picks it too, but stays as typed until the answer changes.
        await type(first.id);
        expect([input.value, count('.selected')]).toEqual([first.id, 1]);
        root.querySelectorAll<HTMLElement>('.toggle-card')[1].click();
        await nextTick();
        expect([first.id, first.label, '']).not.toContain(input.value);
        await type('');
        expect(fields).not.toHaveProperty('background');
    });
});
