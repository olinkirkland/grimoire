import type Adventurer from '@/adventurer';
import { describe, expect, it } from 'vitest';
import bard from '../../test/fixtures/bard.json';
import fresh from '../../test/fixtures/fresh.json';
import wizard from '../../test/fixtures/wizard.json';
import { decodeURI, encodeURI, generateMarkovName, talentBubbleKeys } from './adventurer-util';

const fixtures: Record<string, Adventurer> = {
    fresh: fresh as unknown as Adventurer,
    wizard: wizard as unknown as Adventurer,
    bard: bard as unknown as Adventurer
};

describe('encodeURI / decodeURI', () => {
    for (const [label, source] of Object.entries(fixtures)) {
        it(`round-trips the ${label} fixture with a fresh id`, () => {
            const uri = encodeURI(source);
            expect(uri).toMatch(/^[A-Za-z0-9_-]+$/);

            const decoded = decodeURI(uri) as Adventurer | null;
            expect(decoded).not.toBeNull();
            expect(decoded!.id).not.toBe(source.id);
            expect(decoded!.id).toMatch(/^[0-9a-f-]{36}$/);
            expect({ ...decoded, id: source.id }).toEqual(source);
        });
    }

    it('does not mutate the source adventurer', () => {
        const originalId = fixtures.wizard.id;
        encodeURI(fixtures.wizard);
        expect(fixtures.wizard.id).toBe(originalId);
    });
});

describe('generateMarkovName', () => {
    it('returns null for an empty table', () => {
        expect(generateMarkovName([])).toBeNull();
    });

    it('returns within the cap for 1- and 2-entry tables', () => {
        for (const table of [['anna'], ['anna', 'bert']]) {
            const result = generateMarkovName(table);
            expect(result === null || (typeof result === 'string' && !table.includes(result))).toBe(true);
        }
    });

    it('returns null when the model can only reproduce its inputs', () => {
        expect(generateMarkovName(['anna'])).toBeNull();
        expect(generateMarkovName(['Hans', 'hans'])).toBeNull();
    });

    it('returns a new name from a normal table', () => {
        const table = ['aldric', 'aldous', 'alaric', 'baldric', 'cedric', 'eldric', 'garrick', 'roderick', 'aldwin'];
        for (let i = 0; i < 20; i++) {
            const result = generateMarkovName(table);
            expect(typeof result).toBe('string');
            expect(table).not.toContain((result as string).toLowerCase());
            expect((result as string).length).toBeGreaterThanOrEqual(3);
        }
    });
});

describe('talentBubbleKeys', () => {
    it('adds the second bubble only for talents taken again', () => {
        const talentsData = {
            'animal-companion': { name: '', description: '', takenAgain: true, tricks: [], flaws: [] },
            'primordial-forces': { takenAgain: false, forces: [] }
        };
        expect(talentBubbleKeys('animal-companion', talentsData)).toEqual(['animal-companion', 'animal-companion-2']);
        expect(talentBubbleKeys('primordial-forces', talentsData)).toEqual(['primordial-forces']);
        expect(talentBubbleKeys('mighty', talentsData)).toEqual(['mighty']);
        expect(talentBubbleKeys('odd', { odd: 'not an object' })).toEqual(['odd']);
    });
});
