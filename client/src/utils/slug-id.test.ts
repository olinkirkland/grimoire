import { describe, expect, it } from 'vitest';
import { newId, slugify } from './slug-id';

describe('slugify', () => {
    it('makes lowercase hyphenated words', () => {
        expect(slugify('  Fighter of the North!  ')).toBe('fighter-of-the-north');
        expect(slugify('Éclair Ünder')).toBe('eclair-under');
    });

    it('is empty when nothing usable is left', () => {
        expect(slugify('!!!')).toBe('');
    });

    it('caps the length without a trailing hyphen', () => {
        const slug = slugify('a'.repeat(31) + ' bbbbbbbb');
        expect(slug.length).toBeLessThanOrEqual(32);
        expect(slug.endsWith('-')).toBe(false);
    });
});

describe('newId', () => {
    it('is the slug plus a four character suffix', () => {
        expect(newId('Fighter', [])).toMatch(/^fighter-[a-z0-9]{4}$/);
        expect(newId('???', [])).toMatch(/^item-[a-z0-9]{4}$/);
    });

    it('avoids ids that are taken', () => {
        const values = [0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5];
        let i = 0;
        const random = () => values[i++ % values.length];
        const first = newId('Fighter', [], random);
        expect(first).toBe('fighter-aaaa');
        i = 0;
        const second = newId('Fighter', [first], random);
        expect(second).not.toBe(first);
        expect(second).toMatch(/^fighter-/);
    });

    it('still returns a unique id when the random source never varies', () => {
        const id = newId('Fighter', ['fighter-aaaa'], () => 0);
        expect(id).toBe('fighter-2');
    });
});
