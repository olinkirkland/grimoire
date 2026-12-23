import { describe, expect, it } from 'vitest';
import { firstNumbered, nextFreeName, uniqueName } from './unique-name';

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

    it('counts up an existing trailing (n)', () => {
        expect(uniqueName('Countermagic (2)', ['Countermagic', 'Countermagic (2)'])).toBe('Countermagic (3)');
        expect(uniqueName('Countermagic(7)', ['Countermagic(7)'])).toBe('Countermagic (8)');
        expect(uniqueName('Countermagic (2)', ['Countermagic'])).toBe('Countermagic (2)');
    });

    it('handles a name that is only a number in brackets', () => {
        expect(uniqueName('(1)', ['(1)'])).toBe('(2)');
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
