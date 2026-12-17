import { describe, expect, it } from 'vitest';
import { parseMarkup, plainText } from './markup';

describe('parseMarkup', () => {
    it('keeps plain text as one node', () => {
        expect(parseMarkup('Just words.')).toEqual([{ type: 'text', text: 'Just words.' }]);
    });

    it('parses bold and italic', () => {
        expect(parseMarkup('A **bold** and _soft_ word')).toEqual([
            { type: 'text', text: 'A ' },
            { type: 'strong', children: [{ type: 'text', text: 'bold' }] },
            { type: 'text', text: ' and ' },
            { type: 'em', children: [{ type: 'text', text: 'soft' }] },
            { type: 'text', text: ' word' }
        ]);
    });

    it('nests italic inside bold', () => {
        expect(parseMarkup('**a _b_ c**')).toEqual([
            {
                type: 'strong',
                children: [
                    { type: 'text', text: 'a ' },
                    { type: 'em', children: [{ type: 'text', text: 'b' }] },
                    { type: 'text', text: ' c' }
                ]
            }
        ]);
    });

    it('turns line breaks into break nodes', () => {
        expect(parseMarkup('one\ntwo\r\nthree')).toEqual([
            { type: 'text', text: 'one' },
            { type: 'break' },
            { type: 'text', text: 'two' },
            { type: 'break' },
            { type: 'text', text: 'three' }
        ]);
    });

    it('leaves unclosed markers as text', () => {
        expect(parseMarkup('a **b')).toEqual([{ type: 'text', text: 'a **b' }]);
        expect(parseMarkup('a _b')).toEqual([{ type: 'text', text: 'a _b' }]);
        expect(parseMarkup('****')).toEqual([{ type: 'text', text: '****' }]);
    });

    it('ignores underscores inside words', () => {
        expect(parseMarkup('snake_case_name')).toEqual([{ type: 'text', text: 'snake_case_name' }]);
    });

    it('handles italics with dashes and punctuation', () => {
        const nodes = parseMarkup('style: _brawling—ranged_.');
        expect(nodes[1]).toEqual({ type: 'em', children: [{ type: 'text', text: 'brawling—ranged' }] });
        expect(plainText(nodes)).toBe('style: brawling—ranged.');
    });

    it('never produces HTML', () => {
        expect(parseMarkup('<b>x</b>')).toEqual([{ type: 'text', text: '<b>x</b>' }]);
    });
});
