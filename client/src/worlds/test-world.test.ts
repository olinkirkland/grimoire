import { parseWorld } from '@/schema/index';
import { describe, expect, it } from 'vitest';
import testWorld from './test-world.json';

function parsed() {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.value;
}

describe('test world content', () => {
    it('carries the full legacy Grimwild lists', () => {
        const sizes = Object.fromEntries(Object.entries(parsed().lists).map(([id, list]) => [id, list.items.length]));
        expect(sizes).toEqual({
            'heritage.folk': 36,
            'heritage.land': 36,
            'heritage.mood': 36,
            'story.backgrounds': 17,
            'story.traits': 12,
            'story.desires': 12,
            'look.age': 36,
            'look.body': 36,
            'look.clothing': 36,
            'look.eyes': 36,
            'look.hair': 36,
            'look.voice': 36,
            'weapon.styles': 5,
            'weapon.origins': 18,
            'magic.spell.style': 36,
            'magic.spell.essence': 36,
            'magic.spell.form': 36,
            'magic.schools': 8,
            'names.arabic': 49,
            'names.celtic': 49,
            'names.dwarven': 50,
            'names.english': 49,
            'names.fae': 50,
            'names.french': 50,
            'names.german': 50,
            'names.halfling': 50,
            'names.italian': 49,
            'names.japanese': 49,
            'names.orcish': 49,
            'names.slavic': 49,
            'names.spanish': 50
        });
    });

    it('gives every background three wises', () => {
        for (const entry of parsed().lists['story.backgrounds']?.items ?? []) {
            if (typeof entry === 'string') throw new Error(`Background "${entry}" has no wises`);
            expect(entry.payload, entry.id).toHaveLength(3);
        }
    });

    it('has the Fighter and Wizard, each naming its core talent and its other talents', () => {
        const world = parsed();
        const byPath = (id: string) => {
            const path = world.paths.find((candidate) => candidate.id === id);
            return [path?.coreTalent, ...(path?.talents ?? [])];
        };
        expect(world.talents.filter((talent) => talent.core).map((talent) => talent.id)).toEqual([
            'weapon-mastery',
            'spellcraft'
        ]);
        expect(byPath('fighter')).toEqual([
            'weapon-mastery',
            'arcane-training',
            'bulwark',
            'control',
            'got-your-back',
            'measured-tones',
            'swift-recovery',
            'tactician'
        ]);
        expect(byPath('wizard')).toEqual([
            'spellcraft',
            'alchemist',
            'archivist',
            'component-pouch',
            'colleagues',
            'countermagic',
            'mastered-theorem',
            'specialty-school'
        ]);
    });
});
