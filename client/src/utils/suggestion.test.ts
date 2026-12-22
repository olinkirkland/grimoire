import { suggestionSchema } from '@/blocks/suggestion';
import { describe, expect, it } from 'vitest';
import {
    composeSuggestion,
    fillSlots,
    fillTemplate,
    randomSuggestion,
    rollWords,
    rowLists,
    templateListIds,
    type Random
} from './suggestion';

const LISTS = {
    style: { items: ['Brawling', 'Fencing'] },
    origin: { items: [{ id: 'lost', label: 'etched with loss' }, 'stolen'] },
    empty: { items: [] }
};

/** A random source that returns `values` in turn (then repeats the last). */
function sequence(...values: number[]): Random {
    let index = 0;
    return () => values[Math.min(index++, values.length - 1)];
}

describe('templates', () => {
    it('reads list ids from braces, each once, in order', () => {
        expect(templateListIds('{style} of {origin}, {style} again')).toEqual(['style', 'origin']);
        expect(templateListIds('{ style }')).toEqual(['style']);
        expect(templateListIds('no slots')).toEqual([]);
    });

    it('fills braces with words and keeps unknown ones', () => {
        expect(fillTemplate('{style} of {origin}', { style: 'Fencing', origin: 'stolen' })).toBe('Fencing of stolen');
        expect(fillTemplate('{style} {missing}', { style: 'Fencing' })).toBe('Fencing {missing}');
    });

    it('shows rows for the template’s assigned lists, or every list without one', () => {
        const source = { lists: ['style', 'origin'] };
        expect(rowLists(source, '{origin} and {other}')).toEqual(['origin']);
        expect(rowLists(source, undefined)).toEqual(['style', 'origin']);
    });
});

describe('rolling', () => {
    it('rolls a word per list, using item labels', () => {
        expect(rollWords(['style', 'origin'], LISTS, {}, new Set(), sequence(0.9, 0))).toEqual({
            style: 'Fencing',
            origin: 'etched with loss'
        });
    });

    it('keeps the words of locked lists', () => {
        const words = rollWords(['style', 'origin'], LISTS, { style: 'Brawling' }, new Set(['style']), sequence(0.9));
        expect(words).toEqual({ style: 'Brawling', origin: 'stolen' });
    });

    it('skips missing and empty lists', () => {
        expect(rollWords(['empty', 'nope'], LISTS)).toEqual({});
    });

    it('composes words side by side without a template', () => {
        expect(composeSuggestion({ lists: ['style', 'origin'] }, undefined, { style: 'A', origin: 'B' })).toBe('A B');
        expect(composeSuggestion({ lists: ['style'] }, '{style}!', { style: 'A' })).toBe('A!');
    });

    it('fills a random template when there are templates', () => {
        const source = { lists: ['style', 'origin'], templates: ['x', '{style} of {origin}'] };
        expect(randomSuggestion(source, LISTS, sequence(0.9, 0, 0.9))).toBe('Brawling of stolen');
    });

    it('takes an item of a random usable list without templates', () => {
        const source = { lists: ['empty', 'style', 'origin'] };
        expect(randomSuggestion(source, LISTS, sequence(0.9, 0))).toBe('etched with loss');
        expect(randomSuggestion({ lists: ['empty'] }, LISTS)).toBe('');
    });
});

describe('fillSlots', () => {
    it('fills the first empty entry', () => {
        expect(fillSlots(['a', '', ''], 3, 'x')).toEqual(['a', 'x', '']);
    });

    it('adds an entry when all are filled and there is room', () => {
        expect(fillSlots(['a', 'b'], 3, 'x')).toEqual(['a', 'b', 'x']);
    });

    it('replaces the last entry when full', () => {
        expect(fillSlots(['a', 'b'], 2, 'x')).toEqual(['a', 'x']);
    });
});

describe('suggestionSchema', () => {
    it('accepts a suggestion whose templates name its lists', () => {
        const result = suggestionSchema.safeParse({ enabled: true, lists: ['style'], templates: ['{style}'] });
        expect(result.success).toBe(true);
    });

    it('rejects an enabled suggestion with no lists', () => {
        const result = suggestionSchema.safeParse({ enabled: true, lists: [] });
        expect(result.error?.issues[0].message).toBe('A suggestion needs at least one list');
    });

    it('rejects templates naming lists that are not assigned', () => {
        const result = suggestionSchema.safeParse({ enabled: false, lists: ['style'], templates: ['{origin}'] });
        expect(result.error?.issues[0]).toMatchObject({ path: ['templates', 0] });
        expect(result.error?.issues[0].message).toContain('"{origin}"');
    });
});
