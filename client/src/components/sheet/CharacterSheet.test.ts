import { describe, expect, it, vi } from 'vitest';

// Real English strings, through vue-i18n's global composer (the app's `t` needs a component instance)
vi.mock('@/i18n/locale', async (importOriginal) => {
    const original = await importOriginal<typeof import('@/i18n/locale')>();
    const global = original.default.global;
    return {
        ...original,
        t: (key: string, data?: Record<string, unknown>) =>
            global.t(key, data ?? {}).replaceAll(/<br\s*\/?>/g, '<span class="br"></span>')
    };
});

import { createAdventurer } from '@/adventurer';
import i18n from '@/i18n/locale';
import { getTalentTemplate } from '@/utils/adventurer-util';
import { createApp, nextTick } from 'vue';
import CharacterSheet from './CharacterSheet.vue';

function makeWizard(talents = ['specialty-school']) {
    const adventurer = createAdventurer('Zéphyrine of the Long Library');
    adventurer.path = 'wizard';
    adventurer.talents = talents;
    // Start from the registry default so the test doesn't depend on the crucible fields' names
    const spellcraft = getTalentTemplate('spellcraft');
    spellcraft.theorems = [{ name: 'Flame Kisses the Wick', magicSchool: 'evocation' }];
    adventurer.talentsData = {
        spellcraft,
        'specialty-school': { magicSchool: 'evocation' }
    };
    adventurer.traits = ['curious', 'quiet'];
    adventurer.notTraits = ['rash'];
    return adventurer;
}

async function mountSheet(talents?: string[]) {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp(CharacterSheet, { adventurer: makeWizard(talents) });
    app.mount(root);
    await nextTick();
    return { root, unmount: () => app.unmount() };
}

describe('CharacterSheet', () => {
    it('renders a wizard: name, core talent, chosen path talent and notes', async () => {
        const { root, unmount } = await mountSheet();
        const text = root.textContent ?? '';

        expect(text).toContain('Zéphyrine of the Long Library');
        expect(text).toContain('Spellcraft');

        // Specialty School is a chosen path talent: its bubble carries a filled mark
        const specialty = Array.from(root.querySelectorAll('.talent-entry')).find((entry) =>
            entry.textContent?.includes('Specialty School')
        );
        expect(specialty?.classList.contains('talent-entry--chosen')).toBe(true);
        // Only the core talent and the chosen talents print: an untaken path talent is left out
        const names = Array.from(root.querySelectorAll('.talent-entry__name')).map((el) => el.textContent);
        expect(names).toEqual(['Spellcraft', 'Specialty School']);

        // Notes come from buildTalentNotes
        expect(text).toContain('All your spells can also be cast with Evocation (Arcane Specialty).');
        expect(text).toContain('Flame Kisses the Wick');

        // Marks are Bubbles: the taken talent's bubble is filled
        expect(specialty?.querySelector('.bubble--round.bubble--filled')).not.toBeNull();
        unmount();
    });

    function entryText(root: HTMLElement, name: string) {
        const entry = Array.from(root.querySelectorAll('.talent-entry')).find((e) =>
            e.querySelector('.talent-entry__name')?.textContent?.includes(name)
        );
        return entry?.querySelector('.talent-entry__text')?.innerHTML ?? '';
    }

    it("prints the official sheet's short wording for a talent that has it", async () => {
        const { root, unmount } = await mountSheet();

        // The core talent's sheet wording carries its growth in brackets, so no second growth note is added
        const spellcraft = entryText(root, 'Spellcraft');
        expect(spellcraft).toContain(
            '[Growth: At levels 2, 4, and 6, gain +1 spell and potent spell per session, +1 theorem.]'
        );
        expect(spellcraft.match(/Growth/g)).toHaveLength(1);
        unmount();
    });

    it('falls back to the full rules text for a talent without sheet wording', async () => {
        const messages = i18n.global.getLocaleMessage('en') as unknown as {
            Step: { Talents: { Colleagues: { sheet?: string } } };
        };
        const colleagues = messages.Step.Talents.Colleagues;
        const sheet = colleagues.sheet;
        try {
            colleagues.sheet = 'The short sheet wording';
            const printed = await mountSheet(['colleagues']);
            expect(entryText(printed.root, 'Colleagues')).toContain('The short sheet wording');
            printed.unmount();

            delete colleagues.sheet;
            const { root, unmount } = await mountSheet(['colleagues']);
            expect(entryText(root, 'Colleagues')).toContain('eccentric wizardly colleague');
            unmount();
        } finally {
            colleagues.sheet = sheet;
        }
    });
});
