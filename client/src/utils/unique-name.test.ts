import { describe, expect, it } from 'vitest';
import { copyName, firstNumbered, nextFreeName, uniqueName } from './unique-name';

describe('uniqueName', () => {
    it('keeps a free name, trimmed', () => {
        expect(uniqueName('  Countermagic ', ['Fireball'])).toBe('Countermagic');
        expect(uniqueName('Countermagic', [])).toBe('Countermagic');
    });

    it('appends (2) on a clash, in any case', () => {
        expect(uniqueName('Countermagic', ['Countermagic'])).toBe('Countermagic (2)');
        expect(uniqueName('countermagic', [' Countermagic '])).toBe('countermagic (2)');
    });

    it('skips numbers already taken', () => {
        expect(uniqueName('Untitled Path', ['Untitled Path', 'Untitled Path (2)', 'Untitled Path (3)'])).toBe(
            'Untitled Path (4)'
        );
    });

    it('counts past the highest number in use, even when the plain name is free', () => {
        expect(uniqueName('foo', ['bar'])).toBe('foo');
        expect(uniqueName('foo', ['foo'])).toBe('foo (2)');
        expect(uniqueName('foo', ['foo (3)'])).toBe('foo (4)');
        expect(uniqueName('foo', ['foo', 'Foo (5)', 'foo (3)', 'food (9)'])).toBe('foo (6)');
        expect(uniqueName('foo (3)', ['foo (3)', 'foo (7)'])).toBe('foo (8)');
    });

    it('keeps a number that is free, and treats a very long one as part of the name', () => {
        expect(uniqueName('foo (2)', ['foo (3)'])).toBe('foo (2)');
        expect(uniqueName('foo', ['foo (12345678901234567890)'])).toBe('foo');
        expect(uniqueName('foo (12345678901234567890)', ['foo (12345678901234567890)'])).toBe(
            'foo (12345678901234567890) (2)'
        );
    });

    it('counts up an existing trailing (n)', () => {
        expect(uniqueName('Countermagic (2)', ['Countermagic', 'Countermagic (2)'])).toBe('Countermagic (3)');
        expect(uniqueName('Countermagic(7)', ['Countermagic(7)'])).toBe('Countermagic (8)');
        expect(uniqueName('Countermagic (2)', ['Countermagic'])).toBe('Countermagic (2)');
    });

    it('handles a name that is only a number in brackets', () => {
        expect(uniqueName('(1)', ['(1)'])).toBe('(2)');
    });
});

describe('copyName', () => {
    it('numbers copies from the second on', () => {
        expect(copyName('Grimwild', ['Grimwild'])).toBe('Grimwild (copy)');
        expect(copyName('Grimwild', ['Grimwild', 'Grimwild (copy)'])).toBe('Grimwild (copy 2)');
        expect(copyName('Grimwild', ['Grimwild (copy)', 'Grimwild (copy 2)'])).toBe('Grimwild (copy 3)');
    });

    it('takes the first free number', () => {
        expect(copyName('Grimwild', ['Grimwild (copy)', 'Grimwild (copy 3)'])).toBe('Grimwild (copy 2)');
        expect(copyName('Grimwild (copy 2)', ['Grimwild (copy 2)'])).toBe('Grimwild (copy)');
    });

    it('numbers a copy of a copy as a copy of the original', () => {
        const taken = ['Grimwild', 'Grimwild (copy)', 'Grimwild (copy 2)'];
        for (const name of [...taken, 'Grimwild (copy) (copy)'])
            expect(copyName(name, taken), name).toBe('Grimwild (copy 3)');
    });

    it('ignores case and spaces around names', () => {
        expect(copyName(' grimwild ', [' GRIMWILD (Copy) '])).toBe('grimwild (copy 2)');
    });

    it('leaves other endings alone, and handles a name that is only an ending', () => {
        expect(copyName('Grimwild (2)', [])).toBe('Grimwild (2) (copy)');
        expect(copyName('Photocopy', [])).toBe('Photocopy (copy)');
        expect(copyName('(copy)', ['(copy)'])).toBe('(copy 2)');
    });
});

describe('nextFreeName', () => {
    it('keeps a free name, and compares names exactly', () => {
        expect(nextFreeName('name', [], '-')).toBe('name');
        expect(nextFreeName('name', ['Name', ' name'], '-')).toBe('name');
    });

    it('takes the first free number from 2, after the separator', () => {
        expect(nextFreeName('name', ['name'], '-')).toBe('name-2');
        expect(nextFreeName('new item', ['new item', 'new item 2', 'new item 4'], ' ')).toBe('new item 3');
    });
});

describe('firstNumbered', () => {
    it('counts up from its start until a name is free', () => {
        const taken = new Set(['x5', 'x6']);
        const next = (from?: number) =>
            firstNumbered(
                (n) => `x${n}`,
                (name) => taken.has(name),
                from
            );
        expect(next()).toBe('x2');
        expect(next(5)).toBe('x7');
    });
});
