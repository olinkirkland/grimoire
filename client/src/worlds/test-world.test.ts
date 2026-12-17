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

    it('has the Fighter and Wizard talents with page numbers', () => {
        const talents = parsed().talents;
        const byPath = (path: string) => talents.filter((talent) => talent.path === path);
        expect(byPath('fighter').map((talent) => talent.id)).toEqual([
            'weapon-mastery',
            'arcane-training',
            'bulwark',
            'control',
            'got-your-back',
            'measured-tones',
            'swift-recovery',
            'tactician'
        ]);
        expect(byPath('wizard').map((talent) => talent.id)).toEqual([
            'spellcraft',
            'alchemist',
            'archivist',
            'component-pouch',
            'colleagues',
            'countermagic',
            'mastered-theorem',
            'specialty-school'
        ]);
        for (const talent of talents) expect(talent.page, talent.id).toBeGreaterThan(0);
    });
});
