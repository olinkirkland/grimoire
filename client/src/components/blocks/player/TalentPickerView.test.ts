import type { TalentPickerBlock } from '@/blocks/talent-picker';
import i18n from '@/i18n/locale';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import { createPinia, setActivePinia } from 'pinia';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, type App } from 'vue';
import TalentPickerView from './TalentPickerView.vue';

let app: App | null = null;
let root: HTMLElement;

function mount(fields: Record<string, string | string[]>, mode?: TalentPickerBlock['mode']) {
    root = document.createElement('div');
    document.body.appendChild(root);
    const pinia = createPinia();
    setActivePinia(pinia);
    const world = useWorldStore().worldById(DEFAULT_WORLD_ID);
    const block = world?.steps.flatMap((step) => step.blocks).find((candidate) => candidate.type === 'talent-picker');
    if (!block) throw new Error('fixture changed');
    const store = useCharacterStore();
    for (const [bind, value] of Object.entries(fields)) store.setField(bind, value);
    app = createApp({
        render: () => h(TalentPickerView, { block: { ...(block as TalentPickerBlock), ...(mode ? { mode } : {}) } })
    });
    app.use(i18n);
    app.use(pinia);
    app.mount(root);
}

/** The talent card whose name is `name` (in the list below, unless `chosen`). */
function card(name: string, chosen = false): HTMLElement | undefined {
    const scope = chosen ? '.talent-picker__chosen' : '.talent-picker__rows';
    return [...root.querySelectorAll<HTMLElement>(`${scope} .talent-card`)].find(
        (candidate) => candidate.querySelector('.talent-card__name')?.textContent === name
    );
}

function addButton(talent: HTMLElement | undefined): HTMLButtonElement | null | undefined {
    return talent?.querySelector<HTMLButtonElement>('.talent-picker__add');
}

function lockButton(talent: HTMLElement | undefined): HTMLButtonElement | null | undefined {
    return talent?.querySelector<HTMLButtonElement>('.popover button');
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
        expect(addButton(arcane)?.disabled).toBe(true);
        const lock = lockButton(arcane);
        expect(lock?.getAttribute('aria-label')).toBe('Why Arcane Training is unavailable');
        // The lock sits to the left of the disabled "+ Add".
        const buttons = [...(arcane?.querySelectorAll('header button') ?? [])];
        expect(buttons.indexOf(lock as Element)).toBeLessThan(buttons.indexOf(addButton(arcane) as Element));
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
        lockButton(mastered)?.click();
        await nextTick();
        expect(mastered?.querySelector('[role="dialog"]')?.textContent).toContain('Needs spellcaster');

        const toggle = root.querySelector<HTMLInputElement>('input[type="checkbox"]');
        expect(toggle?.checked).toBe(true);
        // The label counts the unavailable talents, shown or not.
        const locked = root.querySelectorAll('.talent-card--unavailable').length;
        expect(locked).toBeGreaterThan(0);
        expect(toggle?.closest('label')?.textContent?.trim()).toBe(`Show unavailable talents (${locked})`);
        toggle?.click();
        await nextTick();
        expect(card('Mastered Theorem')).toBeUndefined();
        expect(card('Countermagic')).toBeDefined();
    });

    it('hides the unavailable toggle in open mode, where nothing is unavailable', async () => {
        mount({ path: 'wizard', 'talents.chosen': ['spellcraft'] }, 'open');
        await nextTick();
        expect(root.querySelector('input[type="checkbox"]')).toBeNull();
        expect(root.querySelectorAll('.talent-card--unavailable').length).toBe(0);
    });

    it('puts the core talent first on top and marks chosen rows as Added', async () => {
        mount({ path: 'wizard', 'talents.chosen': ['countermagic', 'spellcraft'] });
        await nextTick();
        const chosen = [...root.querySelectorAll('.talent-picker__chosen .talent-card__name')].map(
            (name) => name.textContent
        );
        expect(chosen).toEqual(['Spellcraft', 'Countermagic']);
        expect(card('Spellcraft', true)?.querySelector('.talent-icon--core')).not.toBeNull();
        expect(card('Countermagic', true)?.querySelector('.talent-icon--core')).toBeNull();

        const added = addButton(card('Countermagic'));
        expect(added?.disabled).toBe(true);
        expect(added?.textContent).toContain('Added');
        expect(card('Countermagic')?.classList.contains('talent-card--unavailable')).toBe(false);
        expect(card('Spellcraft')).toBeUndefined();
    });

    it('lists the path’s own talents first and names each talent’s path from the path’s list', async () => {
        mount({ path: 'fighter', 'talents.chosen': ['weapon-mastery'] });
        await nextTick();
        expect(card('Weapon Mastery', true)?.querySelector('.talent-icon--core')).not.toBeNull();
        const names = [...root.querySelectorAll('.talent-picker__rows .talent-card__name')].map(
            (name) => name.textContent
        );
        expect(names.indexOf('Bulwark')).toBeLessThan(names.indexOf('Countermagic'));
        expect(card('Bulwark')?.textContent).toContain('Fighter');
        expect(card('Countermagic')?.textContent).toContain('Wizard');
    });

    it('shows no book page numbers and opens the rules text from the info button', async () => {
        mount({ path: 'wizard', 'talents.chosen': ['spellcraft'] });
        await nextTick();
        expect(root.textContent).not.toMatch(/page \d/i);
        const countermagic = card('Countermagic');
        expect(countermagic?.querySelector('.talent-card__details')).toBeNull();
        countermagic?.querySelector<HTMLButtonElement>('.talent-card__info')?.click();
        await nextTick();
        expect(countermagic?.querySelector('.talent-card__details')).not.toBeNull();
    });
});
