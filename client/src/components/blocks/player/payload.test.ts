import { describe, expect, it } from 'vitest';
import { applyPayload } from './payload';

/** A field store and a write that keeps it up to date, logging each write. */
function fieldsOf(initial: Record<string, unknown> = {}) {
    const fields: Record<string, unknown> = { ...initial };
    const writes: [string, unknown][] = [];
    const write = (bind: string, value: unknown) => {
        writes.push([bind, value]);
        if (value === undefined) delete fields[bind];
        else fields[bind] = value;
    };
    return { fields, writes, write };
}

describe('applyPayload', () => {
    it('writes the payload to the target, as a copy', () => {
        const { fields, write } = fieldsOf();
        const payload = ['a', 'b', 'c'];
        applyPayload(fields, write, 'background.wises', undefined, payload);
        expect(fields['background.wises']).toEqual(['a', 'b', 'c']);
        expect(fields['background.wises']).not.toBe(payload);
    });

    it('replaces the old payload with the new one when the option changes', () => {
        const { fields, write } = fieldsOf({ 'background.wises': ['a', 'b', 'c'] });
        applyPayload(fields, write, 'background.wises', ['a', 'b', 'c'], ['x', 'y', 'z']);
        expect(fields['background.wises']).toEqual(['x', 'y', 'z']);
    });

    it('clears what the old payload filled, but keeps a value the player changed', () => {
        const untouched = fieldsOf({ 'background.wises': ['a', 'b', 'c'] });
        applyPayload(untouched.fields, untouched.write, 'background.wises', ['a', 'b', 'c'], undefined);
        expect(untouched.fields).not.toHaveProperty('background.wises');

        const edited = fieldsOf({ 'background.wises': ['a', 'mine', 'c'] });
        applyPayload(edited.fields, edited.write, 'background.wises', ['a', 'b', 'c'], undefined);
        expect(edited.fields['background.wises']).toEqual(['a', 'mine', 'c']);
    });

    it('ignores payloads without a target', () => {
        const { fields, writes, write } = fieldsOf({ name: 'x' });
        applyPayload(fields, write, undefined, 'x', 'y');
        expect(writes).toEqual([]);
    });
});
