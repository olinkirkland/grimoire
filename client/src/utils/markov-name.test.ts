import { describe, expect, it } from 'vitest';
import { generateMarkovName, namesOf, rollName } from './markov-name';

describe('generateMarkovName', () => {
    it('returns null for an empty table', () => {
        expect(generateMarkovName([])).toBeNull();
    });

    it('returns null when the chain can only repeat its inputs', () => {
        expect(generateMarkovName(['anna'])).toBeNull();
        expect(generateMarkovName(['Hans', 'hans'])).toBeNull();
    });

    it('returns a new, capitalized name of at least three characters', () => {
        const table = ['aldric', 'aldous', 'alaric', 'baldric', 'cedric', 'eldric', 'garrick', 'roderick', 'aldwin'];
        for (let i = 0; i < 20; i++) {
            const result = generateMarkovName(table);
            expect(typeof result).toBe('string');
            const name = result as string;
            expect(table).not.toContain(name.toLowerCase());
            expect(name.length).toBeGreaterThanOrEqual(3);
            expect(name[0]).toBe(name[0].toUpperCase());
        }
    });

    it('capitalizes each word of a multi-word name', () => {
        const table = ['Lena Vogt', 'Jonas Schneider', 'Mia Weber', 'Leon Fischer', 'Emma Wagner', 'Paul Becker'];
        for (let i = 0; i < 20; i++) {
            const name = generateMarkovName(table);
            if (name === null) continue;
            for (const word of name.split(' ')) expect(word[0]).toBe(word[0].toUpperCase());
        }
    });

    it('never generates more than two words', () => {
        const table = ['Ann Bo Cy Di', 'Al Be Cu Do', 'Ed Fi Go Hu', 'Ira Jo Ka Le', 'Mo Ni Ox Pe'];
        for (let i = 0; i < 50; i++) {
            const name = generateMarkovName(table);
            if (name !== null) expect(name.split(' ').length).toBeLessThanOrEqual(2);
        }
    });

    it('returns null when every chain is longer than two words', () => {
        expect(generateMarkovName(['aa bb cc dd'], () => 0)).toBeNull();
    });

    it('follows the random source it is given', () => {
        const table = ['aldric', 'baldric', 'cedric', 'eldric', 'garrick'];
        expect(generateMarkovName(table, () => 0.3)).toBe(generateMarkovName(table, () => 0.3));
    });
});

describe('namesOf and rollName', () => {
    const lists = {
        dwarven: { items: ['Balin', { id: 'dain', label: 'Dáin' }] },
        fae: { items: ['Aerendil'] }
    };

    it('collects item names of the given lists, skipping missing ones', () => {
        expect(namesOf(['dwarven', 'gone', 'fae'], lists)).toEqual(['Balin', 'Dáin', 'Aerendil']);
        expect(namesOf([], lists)).toEqual([]);
    });

    it('rolls one name, or null without names', () => {
        expect(rollName(['a', 'b', 'c'], () => 0.5)).toBe('b');
        expect(rollName(['a', 'b'], () => 0.9999)).toBe('b');
        expect(rollName([])).toBeNull();
    });
});
