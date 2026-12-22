import { describe, expect, it } from 'vitest';
import { uniqueName } from './unique-name';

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
