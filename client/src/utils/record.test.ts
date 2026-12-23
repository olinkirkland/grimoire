import { describe, expect, it } from 'vitest';
import { isRecord, record } from './record';

describe('record', () => {
    it('gives a plain object back as it is', () => {
        const value = { a: 1 };
        expect(record(value)).toBe(value);
        expect(isRecord(value)).toBe(true);
        expect(isRecord({})).toBe(true);
    });

    it('refuses null, arrays and anything that is no object', () => {
        for (const value of [null, undefined, [], [{ a: 1 }], 'text', 3, true]) {
            expect(record(value)).toBeNull();
            expect(isRecord(value)).toBe(false);
        }
    });
});
