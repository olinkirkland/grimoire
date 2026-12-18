import type { ChoiceBlock } from '@/blocks/choice';
import i18n from '@/i18n/locale';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import ChoiceView from './ChoiceView.vue';

let app: App | null = null;
let root: HTMLElement;

function mount(predicate: (block: ChoiceBlock) => boolean) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const block = useWorldStore()
        .world?.steps.flatMap((step) => step.blocks)
        .find((candidate): candidate is ChoiceBlock => candidate.type === 'choice' && predicate(candidate));
    if (!block) throw new Error('fixture changed');
    app = createApp({ render: () => h(ChoiceView, { block }) });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
    return block;
}

describe('ChoiceView', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('renders path options as path cards and selects on click', async () => {
        const block = mount((candidate) => candidate.source === 'paths');
        const cards = [...root.querySelectorAll<HTMLElement>('.path-card')];
        expect(cards.length).toBeGreaterThan(1);
        expect(root.querySelector('.toggle-card')).toBeNull();
        const wizard = cards.find((card) => card.querySelector('h3')?.textContent === 'Wizard');
        expect(wizard?.querySelector('.path-card__core')?.textContent).toContain('Spellcraft');
        wizard?.click();
        await nextTick();
        expect(useCharacterStore().character.fields[block.bind]).toBe('wizard');
        expect(wizard?.getAttribute('aria-pressed')).toBe('true');
    });

    it('keeps toggle cards for other sources', () => {
        mount((candidate) => candidate.source !== 'paths');
        expect(root.querySelector('.path-card')).toBeNull();
    });

    it('lays short options in a ruled 4-column ledger and long ones in a 2-column one', () => {
        mount((candidate) => candidate.source !== 'paths');
        const list = root.querySelector('.choice__options');
        expect(
            list?.classList.contains('choice__options--short') || list?.classList.contains('choice__options--long')
        ).toBe(true);
        expect(root.querySelectorAll('.choice__cell').length).toBe(root.querySelectorAll('.toggle-card').length);
    });

    it('marks the chosen cell and fades the rest at the pick limit', async () => {
        const block = mount((candidate) => candidate.source !== 'paths' && candidate.pick === 1);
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
});
