import { describe, expect, it } from 'vitest';
import { stripBookPages } from './strip-book-pages';

describe('stripBookPages', () => {
    it('removes page from paths, talents and text blocks (steps and talent pages)', () => {
        const input = {
            id: 'w',
            paths: [{ id: 'a', page: 3 }],
            talents: [
                { id: 't', page: 4, blocks: [{ type: 'text', body: 'x', page: 5 }] },
                { id: 'u', page: 9 }
            ],
            steps: [
                {
                    id: 's',
                    blocks: [
                        { type: 'text', body: 'y', page: 6 },
                        { type: 'other', page: 7 }
                    ]
                }
            ]
        };
        expect(stripBookPages(input)).toEqual({
            id: 'w',
            paths: [{ id: 'a' }],
            talents: [{ id: 't', blocks: [{ type: 'text', body: 'x' }] }, { id: 'u' }],
            steps: [
                {
                    id: 's',
                    blocks: [
                        { type: 'text', body: 'y' },
                        { type: 'other', page: 7 }
                    ]
                }
            ]
        });
    });

    it('does not change its input and passes other values through', () => {
        const input = { paths: [{ id: 'a', page: 1 }] };
        stripBookPages(input);
        expect(input.paths[0]).toEqual({ id: 'a', page: 1 });
        expect(stripBookPages(null)).toBeNull();
        expect(stripBookPages('x')).toBe('x');
        expect(stripBookPages({ paths: 'nope', talents: [null] })).toEqual({ paths: 'nope', talents: [null] });
    });
});
