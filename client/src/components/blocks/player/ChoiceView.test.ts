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
});
