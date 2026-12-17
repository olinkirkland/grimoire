import i18n from '@/i18n/locale';
import { parseCharacter, type Character } from '@/schema/character';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import { parseWorld } from '@/schema/parse-world';
import type { World } from '@/schema/world';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import CharacterSheet from './CharacterSheet.vue';

function loadWorld(): World {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error('test world is invalid');
    return result.value;
}

async function render(world: World, character: Character) {
    const root = document.createElement('div');
    const app = createApp({ render: () => h(CharacterSheet, { world, character }) });
    app.use(i18n);
    app.mount(root);
    await nextTick();
    return { root, unmount: () => app.unmount() };
}

function wizard(world: World): Character {
    const result = parseCharacter(sampleCharacter(), world);
    if (!result.ok) throw new Error('sample character is invalid');
    return result.value;
}

const text = (el: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

describe('CharacterSheet', () => {
    it('prints the Wizard with names, talents, values and empty trackers', async () => {
        const world = loadWorld();
        const { root, unmount } = await render(world, wizard(world));

        expect(root.querySelectorAll('[data-region]')).toHaveLength(7);
        const all = text(root);
        expect(all).toContain('Ilsa');
        expect(all).toContain('Elves of the Misty Isles');
        expect(all).toMatch(/cartography.*local spirits.*lost relics/);
        // Ids print as names
        expect(all).toContain('Wizard');
        expect(all).not.toContain('mastered-theorem');
        expect(all).toContain('Curious, Stubborn');

        const talents = [...root.querySelectorAll('[data-talent]')];
        expect(talents.map((el) => text(el.querySelector('h4')))).toEqual([
            expect.stringContaining('Spellcraft'),
            expect.stringContaining('Mastered Theorem')
        ]);
        expect(text(talents[0])).toMatch(/Flaming Claw.*Slime Wall.*Dazzling Aura.*Spirit Gate/);
        expect(text(talents[1])).toContain('Slime Wall');
        // Spellcraft: 4 + 3 and 2 + 3 boxes; Mastered Theorem: 1 box; Spark and Story: 2 boxes each
        expect(talents[0].querySelectorAll('.bubble')).toHaveLength(12);
        expect(talents[1].querySelectorAll('.bubble')).toHaveLength(1);
        expect(root.querySelectorAll('.bubble--filled, .bubble--marked')).toHaveLength(0);
        expect(root.querySelector('[data-region="conditions"]')?.querySelectorAll('.bubble')).toHaveLength(4);
        // No markup markers leak into the print
        expect(all).not.toMatch(/\*\*/);
        unmount();
    });

    it('prints a Fighter with the pool as circles and blank fields left empty', async () => {
        const world = loadWorld();
        const fighter: Character = {
            ...wizard(world),
            fields: { path: 'fighter', 'talents.chosen': ['weapon-mastery', 'bulwark'] }
        };
        const { root, unmount } = await render(world, fighter);

        const talents = [...root.querySelectorAll('[data-talent]')];
        expect(talents.map((el) => text(el.querySelector('h4')))).toEqual([
            expect.stringContaining('Weapon Mastery'),
            expect.stringContaining('Bulwark')
        ]);
        expect(talents[1].querySelectorAll('.bubble--round')).toHaveLength(2);
        expect(text(root)).toContain('Fighter');
        // Unanswered fields still print their label with an empty line
        const name = [...root.querySelectorAll('.sheet-field')].find((el) => text(el).includes('Name'));
        expect(name).toBeDefined();
        expect(text(name?.querySelector('.sheet-field__value') ?? null)).toBe('');
        unmount();
    });
});
