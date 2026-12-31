import type { TalentPickerBlock } from '@/blocks/talent-picker';
import { useCharacterStore } from '@/store/character-store';
import { DEFAULT_WORLD_ID, useWorldStore } from '@/store/world-store';
import testWorld from '@/worlds/test-world.json';
import { beforeEach, describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import TalentCard from './TalentCard.vue';
import TalentPickerView from './TalentPickerView.vue';
import { freshPinia, mountComponent } from '@/test/mount-component-test-helper';

let root: HTMLElement;

function mount(fields: Record<string, string | string[]>, mode?: TalentPickerBlock['mode']) {
    const pinia = freshPinia();
    const world = useWorldStore().worldById(DEFAULT_WORLD_ID);
    const block = world?.steps.flatMap((step) => step.blocks).find((candidate) => candidate.type === 'talent-picker');
    if (!block) throw new Error('fixture changed');
    const store = useCharacterStore();
    for (const [bind, value] of Object.entries(fields)) store.setField(bind, value);
    ({ root } = mountComponent(
        () => h(TalentPickerView, { block: { ...(block as TalentPickerBlock), ...(mode ? { mode } : {}) } }),
        { pinia }
    ));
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

    it('shows a path without a core talent with no core line, and its picks still work', async () => {
        const pinia = freshPinia();
        const document = structuredClone(testWorld) as unknown as { id: string; paths: Record<string, unknown>[] };
        document.id = 'no-core';
        delete document.paths[0].coreTalent;
        const imported = useWorldStore().importText(JSON.stringify(document));
        if (!imported.ok) throw new Error('fixture changed');
        const store = useCharacterStore();
        store.character.worldId = imported.id;
        store.setField('path', 'fighter');
        const block = useWorldStore()
            .worldById(DEFAULT_WORLD_ID)
            ?.steps.flatMap((step) => step.blocks)
            .find((candidate) => candidate.type === 'talent-picker');
        if (!block) throw new Error('fixture changed');
        ({ root } = mountComponent(() => h(TalentPickerView, { block: block as TalentPickerBlock }), {
            pinia
        }));
        await nextTick();
        expect(root.querySelector('.talent-picker__chosen .talent-card')).toBeNull();
        expect(root.textContent).not.toContain('Weapon Mastery ');
        expect(addButton(card('Bulwark'))?.disabled).toBe(false);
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
        expect(card('Spellcraft', true)?.querySelector('.talent-icon')?.textContent).toContain('◈');
        expect(card('Countermagic', true)?.querySelector('.talent-icon')?.textContent).toContain('⬦');

        const added = addButton(card('Countermagic'));
        expect(added?.disabled).toBe(true);
        expect(added?.textContent).toContain('Added');
        expect(card('Countermagic')?.classList.contains('talent-card--unavailable')).toBe(false);
        expect(card('Spellcraft')).toBeUndefined();
    });

    it('lists the path’s own talents first and names each talent’s path from the path’s list', async () => {
        mount({ path: 'fighter', 'talents.chosen': ['weapon-mastery'] });
        await nextTick();
        expect(card('Weapon Mastery', true)?.querySelector('.talent-icon')?.textContent).toContain('◈');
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

    it('fills in the variables of a talent’s text and growth, with a space after the growth label', async () => {
        const pinia = freshPinia();
        useCharacterStore().setField('heritage.name', 'Elf');
        const text = 'As {{heritage.name}}';
        const talent = { id: 'a', name: 'A', core: false, text, growth: text };
        ({ root } = mountComponent(() => h(TalentCard, { talent, pathName: 'P' }), { pinia }));
        root.querySelector<HTMLButtonElement>('.talent-card__info')?.click();
        await nextTick();
        const details = root.querySelector('.talent-card__details');
        expect(details?.querySelector('.rich-text')?.textContent).toBe('As Elf');
        // The browser shows a run of spaces as one.
        expect(details?.querySelector('p.secondary')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Growth: As Elf');
    });
});
