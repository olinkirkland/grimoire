import { suggestionSchema } from '@/blocks/suggestion';
import { describe, expect, it } from 'vitest';
import {
    composeSuggestion,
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
        // Dotted ids, as the default system's lists have.
        expect(templateListIds('{heritage.folk} of the {heritage.land}')).toEqual(['heritage.folk', 'heritage.land']);
        expect(
            fillTemplate('{heritage.folk} of the {heritage.land}', { 'heritage.folk': 'Elf', 'heritage.land': 'Marsh' })
        ).toBe('Elf of the Marsh');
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

describe('suggestionSchema', () => {
    it('accepts a suggestion whose templates name its lists', () => {
        const result = suggestionSchema.safeParse({ type: 'list', lists: ['style'], templates: ['{style}'] });
        expect(result.success).toBe(true);
    });

    it('rejects a list suggestion with no lists', () => {
        const result = suggestionSchema.safeParse({ type: 'list', lists: [] });
        expect(result.error?.issues[0].message).toBe('A suggestion needs at least one list');
    });

    it('rejects templates naming lists that are not assigned', () => {
        const result = suggestionSchema.safeParse({ type: 'list', lists: ['style'], templates: ['{origin}'] });
        expect(result.error?.issues[0]).toMatchObject({ path: ['templates', 0] });
        expect(result.error?.issues[0].message).toContain('"{origin}"');
    });

    it('rejects an unknown type and the old on/off shape', () => {
        expect(suggestionSchema.safeParse({ type: 'other', lists: ['style'] }).success).toBe(false);
        expect(suggestionSchema.safeParse({ enabled: true, lists: ['style'] }).success).toBe(false);
    });

    it('accepts a Markov suggestion with ticked lists among its lists', () => {
        const markov = { type: 'markov', badge: 'Names', text: '_Roll_', lists: ['a', 'b'], ticked: ['b'] };
        expect(suggestionSchema.safeParse(markov).success).toBe(true);
        expect(suggestionSchema.safeParse({ type: 'markov', lists: ['a'] }).success).toBe(true);
    });

    it('rejects a Markov suggestion with no lists, a stray ticked list or templates', () => {
        const empty = suggestionSchema.safeParse({ type: 'markov', lists: [] });
        expect(empty.error?.issues[0]).toMatchObject({
            path: ['lists'],
            message: 'A suggestion needs at least one list'
        });
        const stray = suggestionSchema.safeParse({ type: 'markov', lists: ['a'], ticked: ['b'] });
        expect(stray.error?.issues[0]).toMatchObject({ path: ['ticked', 0] });
        expect(suggestionSchema.safeParse({ type: 'markov', lists: ['a'], templates: ['{a}'] }).success).toBe(false);
    });
});
