import type { TalentPickerBlock } from '@/blocks/talent-picker';
import i18n from '@/i18n/locale';
import { useCharacterStore } from '@/store/character-store';
import { useWorldStore } from '@/store/world-store';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import TalentPickerView from './TalentPickerView.vue';

let app: App | null = null;
let root: HTMLElement;

function mount(fields: Record<string, string | string[]>) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const world = useWorldStore().world;
    const block = world?.steps.flatMap((step) => step.blocks).find((candidate) => candidate.type === 'talent-picker');
    if (!block) throw new Error('fixture changed');
    const store = useCharacterStore();
    for (const [bind, value] of Object.entries(fields)) store.setField(bind, value);
    app = createApp({ render: () => h(TalentPickerView, { block: block as TalentPickerBlock }) });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
}

/** The talent card whose name is `name`. */
function card(name: string): HTMLElement | undefined {
    return [...root.querySelectorAll<HTMLElement>('.talent-card')].find(
        (candidate) => candidate.querySelector('.talent-card__name')?.textContent === name
    );
}

describe('TalentPickerView', () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => {
        app?.unmount();
        root.remove();
    });

    it('shows a Wizard Arcane Training dimmed, with a lock that explains why', async () => {
        mount({ path: 'wizard', 'talents.chosen': ['spellcraft'] });
        await nextTick();
        const arcane = card('Arcane Training');
        expect(arcane?.classList.contains('talent-card--unavailable')).toBe(true);
        expect(arcane?.querySelector<HTMLButtonElement>('button:not([aria-label])')?.disabled).toBe(true);
        const lock = arcane?.querySelector<HTMLButtonElement>('button[aria-label]');
        expect(lock?.getAttribute('aria-label')).toBe('Why Arcane Training is unavailable');
        lock?.click();
        await nextTick();
        expect(arcane?.querySelector('[role="dialog"]')?.textContent).toContain(
            'Not for spellcasters: you already cast spells.'
        );
        expect(card('Countermagic')?.classList.contains('talent-card--unavailable')).toBe(false);
    });

    it('gives a Fighter generated messages and hides unavailable talents on request', async () => {
        mount({ path: 'fighter', 'talents.chosen': ['weapon-mastery'] });
        await nextTick();
        expect(card('Arcane Training')?.classList.contains('talent-card--unavailable')).toBe(false);
        const mastered = card('Mastered Theorem');
        mastered?.querySelector<HTMLButtonElement>('button[aria-label]')?.click();
        await nextTick();
        expect(mastered?.querySelector('[role="dialog"]')?.textContent).toContain('Needs spellcaster');

        const toggle = root.querySelector<HTMLInputElement>('input[type="checkbox"]');
        expect(toggle?.checked).toBe(true);
        toggle?.click();
        await nextTick();
        expect(card('Mastered Theorem')).toBeUndefined();
        expect(card('Countermagic')).toBeDefined();
    });
});
