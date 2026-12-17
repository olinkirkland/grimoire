import { parseCharacter, parseWorld, type Character, type World } from '@/schema';
import { sampleCharacter } from '@/schema/__fixtures__/sample-character';
import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { characterSummary, toRoman } from './character-summary';

function world(): World {
    const result = parseWorld(testWorld);
    if (!result.ok) throw new Error('test world is invalid');
    return result.value;
}

function character(fields: Record<string, unknown>): Character {
    const result = parseCharacter({ ...sampleCharacter(), fields }, world());
    if (!result.ok) throw new Error(JSON.stringify(result.errors));
    return result.value;
}

describe('characterSummary', () => {
    it('summarises a complete character with labels from the world', () => {
        const summary = characterSummary(character(sampleCharacter().fields), world(), 'Unnamed');
        expect(summary).toEqual({
            id: 'sample-ilsa',
            badge: 'II • Wizard',
            name: 'Ilsa',
            subtitle: 'Elves of the Misty Isles • Wizard',
            wises: ['cartography', 'local spirits', 'lost relics'],
            chips: ['Curious', 'Stubborn']
        });
    });

    it('falls back to the folk label, then to nothing, and fills wises from the background', () => {
        const summary = characterSummary(
            character({ 'heritage.folk': 'elves', 'background.wises': ['survival', ' ', 'tracks'] }),
            world(),
            'Unnamed'
        );
        expect(summary.subtitle).toBe('Elves');
        expect(summary.wises).toEqual(['survival', 'tracks']);
        expect(summary.badge).toBe('');
    });

    it('names a blank character with the fallback', () => {
        const summary = characterSummary(character({}), world(), 'Unnamed');
        expect(summary).toMatchObject({ name: 'Unnamed', badge: '', subtitle: '', wises: [], chips: [] });
    });

    it('shows a custom answer as typed', () => {
        const summary = characterSummary(character({ 'heritage.folk': 'Skyborn', path: 'fighter' }), world(), 'x');
        expect(summary.subtitle).toBe('Skyborn • Fighter');
        expect(summary.badge).toBe('I • Fighter');
    });
});

describe('toRoman', () => {
    it('writes numerals', () => {
        expect([1, 2, 4, 9, 14, 40, 1994].map(toRoman)).toEqual(['I', 'II', 'IV', 'IX', 'XIV', 'XL', 'MCMXCIV']);
    });
});
