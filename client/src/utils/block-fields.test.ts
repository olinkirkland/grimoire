import { describe, expect, it } from 'vitest';
import {
    blockIssues,
    blockRecord,
    draftRefs,
    draftVariables,
    listValue,
    numberValue,
    setField,
    stringsValue,
    textValue
} from './block-fields';

describe('block field helpers', () => {
    it('reads anything that is not an object as an empty block', () => {
        expect(blockRecord('junk')).toEqual({});
        expect(blockRecord([1])).toEqual({});
        expect(blockRecord(null)).toEqual({});
    });

    it('sets a field, removes it on undefined and keeps unknown keys', () => {
        const block = { type: 'text', body: 'Hi', extra: 1 };
        expect(setField(block, 'title', 'T')).toEqual({ ...block, title: 'T' });
        expect(setField({ ...block, title: 'T' }, 'title', undefined)).toEqual(block);
        expect(setField('junk', 'type', 'text')).toEqual({ type: 'text' });
        expect(block).toEqual({ type: 'text', body: 'Hi', extra: 1 });
    });

    it('reads values of the wrong type without failing', () => {
        expect(textValue(undefined)).toBe('');
        expect(textValue(3)).toBe('3');
        expect(textValue({ a: 1 })).toBe('{"a":1}');
        expect(numberValue('3')).toBeNull();
        expect(numberValue(NaN)).toBeNull();
        expect(numberValue(2)).toBe(2);
        expect(listValue('x')).toEqual([]);
        expect(stringsValue('lists.a')).toEqual(['lists.a']);
        expect(stringsValue(['a', 2])).toEqual(['a', '2']);
        expect(stringsValue(undefined)).toEqual([]);
    });

    it("lists the problems of a block's own schema", () => {
        expect(blockIssues({ type: 'text', body: 'Hi' })).toEqual([]);
        expect(blockIssues({ type: 'text' }).map((issue) => issue.path)).toEqual(['body']);
        expect(blockIssues({ type: 'text-list', count: 3, max: 2, bind: 'x' }).map((issue) => issue.path)).toEqual([
            'max'
        ]);
        expect(blockIssues({ type: 'nope' })[0].message).toContain('Unknown block type');
        expect(blockIssues('junk')).not.toEqual([]);
    });

    it('collects the lists and binds of an unfinished draft', () => {
        const document = {
            lists: { folk: {}, mood: {} },
            steps: [{ blocks: [{ bind: 'name' }, { bind: 3 }, 'junk'] }, 'junk', { blocks: 'junk' }],
            talents: [{ blocks: [{ bind: 'spell' }, { bind: 'name' }] }]
        };
        expect(draftRefs(document)).toEqual({ lists: ['folk', 'mood'], binds: ['name', 'spell'] });
        expect(draftRefs({})).toEqual({ lists: [], binds: [] });
    });

    it('offers every bind as a variable, with the parts of answers that have them', () => {
        const stats = { type: 'stats', bind: 'stats', stats: [{ id: 'brawn' }, { id: '' }, null] };
        const document = {
            steps: [
                { blocks: [stats, { type: 'text-field', bind: 'Not a path' }] },
                { blocks: [{ type: 'frame', blocks: [{ type: 'plus-minus', bind: 'traits' }] }] }
            ],
            talents: [{ blocks: [{ type: 'text-field', bind: 'talents.x.pet' }] }]
        };
        expect(draftVariables(document)).toEqual([
            'stats',
            'stats.brawn',
            'traits',
            'traits.plus',
            'traits.minus',
            'talents.x.pet'
        ]);
        expect(draftVariables({})).toEqual([]);
    });
});
