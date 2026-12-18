import { parseWorld } from '@/schema/index';
import { describe, expect, it } from 'vitest';
import testWorld from './test-world.json';

function parsed() {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.value;
}

describe('test world content', () => {
    it('carries the full legacy Grimwild tables', () => {
        const sizes = Object.fromEntries(
            Object.entries(parsed().tables).map(([id, table]) => [id, table.entries.length])
        );
        expect(sizes).toEqual({
            'heritage-folk': 36,
            'heritage-land': 36,
            'heritage-mood': 36,
            backgrounds: 17,
            traits: 12,
            desires: 12,
            'look-age': 36,
            'look-body': 36,
            'look-clothing': 36,
            'look-eyes': 36,
            'look-hair': 36,
            'look-voice': 36,
            'weapon-styles': 5,
            'weapon-origins': 18,
            'spell-style': 36,
            'spell-essence': 36,
            'spell-form': 36,
            'magic-schools': 8
        });
    });

    it('gives every background three wises', () => {
        for (const entry of parsed().tables.backgrounds?.entries ?? []) {
            if (typeof entry === 'string') throw new Error(`Background "${entry}" has no wises`);
            expect(entry.payload?.['background.wises'], entry.id).toHaveLength(3);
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
