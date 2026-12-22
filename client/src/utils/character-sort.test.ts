import { describe, expect, it } from 'vitest';
import type { CharacterSummary } from './character-summary';
import { isCharacterSort, sortCharacters } from './character-sort';

const summary = (id: string, name: string, editedAt?: string): CharacterSummary => ({
    id,
    name,
    path: '',
    world: 'Grimwild',
    portrait: null,
    ...(editedAt ? { editedAt } : {})
});

const list = [
    summary('a', 'vera', '2026-12-01T00:00:00.000Z'),
    summary('b', 'Bram'),
    summary('c', 'Ilsa', '2026-12-20T00:00:00.000Z'),
    summary('d', 'Aldo'),
    summary('e', 'Corin', 'garbage')
];

describe('sortCharacters', () => {
    it('puts the latest edit first and characters without an edit time last, by name', () => {
        expect(sortCharacters(list, 'edited').map((s) => s.id)).toEqual(['c', 'a', 'd', 'b', 'e']);
    });

    it('sorts A–Z ignoring case', () => {
        expect(sortCharacters(list, 'name').map((s) => s.name)).toEqual(['Aldo', 'Bram', 'Corin', 'Ilsa', 'vera']);
    });

    it('leaves the input alone', () => {
        const before = list.map((s) => s.id);
        sortCharacters(list, 'name');
        expect(list.map((s) => s.id)).toEqual(before);
    });
});

describe('isCharacterSort', () => {
    it('accepts only the known sorts', () => {
        expect(isCharacterSort('edited')).toBe(true);
        expect(isCharacterSort('name')).toBe(true);
        expect(isCharacterSort('level')).toBe(false);
        expect(isCharacterSort(null)).toBe(false);
    });
});
