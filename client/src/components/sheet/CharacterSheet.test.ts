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
import { getTalentTemplate } from '@/utils/adventurer-util';
import { createApp, nextTick } from 'vue';
import CharacterSheet from './CharacterSheet.vue';

function makeWizard() {
    const adventurer = createAdventurer('Zéphyrine of the Long Library');
    adventurer.path = 'wizard';
    adventurer.talents = ['familiar'];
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

async function mountSheet() {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const app = createApp(CharacterSheet, { adventurer: makeWizard() });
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
        const colleagues = Array.from(root.querySelectorAll('.talent-entry')).find((entry) =>
            entry.textContent?.includes('Colleagues')
        );
        expect(colleagues?.classList.contains('talent-entry--chosen')).toBe(false);

        // Notes come from buildTalentNotes
        expect(text).toContain('Familiar: Pipkin (A one-eared jackdaw)');
        expect(text).toContain('Flame Kisses the Wick');

        // roughjs drew the marks as SVG
        expect(root.querySelectorAll('svg.rough-mark path').length).toBeGreaterThan(0);
        unmount();
    });
});
