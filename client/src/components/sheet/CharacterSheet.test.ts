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

function makeWizard(talents = ['familiar']) {
    const adventurer = createAdventurer('Zéphyrine of the Long Library');
    adventurer.path = 'wizard';
    adventurer.talents = talents;
    // Start from the registry default so the test doesn't depend on the crucible fields' names
    const spellcraft = getTalentTemplate('spellcraft');
    spellcraft.theorems = [{ name: 'Flame Kisses the Wick', magicSchool: 'evocation' }];
    adventurer.talentsData = {
        spellcraft,
        familiar: { name: 'Pipkin', description: 'A one-eared jackdaw' }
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

        // Familiar is a chosen path talent: its bubble carries a filled mark
        const familiar = Array.from(root.querySelectorAll('.talent-entry')).find((entry) =>
            entry.textContent?.includes('Familiar')
        );
        expect(familiar?.classList.contains('talent-entry--chosen')).toBe(true);
        // Only the core talent and the chosen talents print: an untaken path talent is left out
        const names = Array.from(root.querySelectorAll('.talent-entry__name')).map((el) => el.textContent);
        expect(names).toEqual(['Spellcraft', 'Familiar']);

        // Notes come from buildTalentNotes
        expect(text).toContain('Familiar: Pipkin (A one-eared jackdaw)');
        expect(text).toContain('Flame Kisses the Wick');

        // Marks are Bubbles: the taken talent's bubble is filled
        expect(familiar?.querySelector('.bubble--round.bubble--filled')).not.toBeNull();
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

        // Familiar's full rules text says "an extension of yourself"; the sheet wording does not
        const familiar = entryText(root, 'Familiar');
        expect(familiar).toContain('You manifest a small magical creature. You can communicate telepathically');
        expect(familiar).not.toContain('extension of yourself');

        // The core talent's sheet wording carries its growth in brackets, so no second growth note is added
        const spellcraft = entryText(root, 'Spellcraft');
        expect(spellcraft).toContain('[Growth: 2 levels/1 spell, potent spell, and spell theorem]');
        expect(spellcraft.match(/Growth/g)).toHaveLength(1);
        unmount();
    });

    it('falls back to the full rules text for a talent without sheet wording', async () => {
        const messages = i18n.global.getLocaleMessage('en') as unknown as {
            Step: { Talents: { Colleagues: { sheet?: string } } };
        };
        const colleagues = messages.Step.Talents.Colleagues;
        const sheet = colleagues.sheet;
        delete colleagues.sheet;
        try {
            const { root, unmount } = await mountSheet(['familiar', 'colleagues']);
            // Only the full description italicises "powerful, eccentric"
            expect(entryText(root, 'Colleagues')).toContain('<em>powerful, eccentric</em>');
            unmount();
        } finally {
            colleagues.sheet = sheet;
        }
    });
});
