import { describe, expect, it } from 'vitest';
import { entryPlaceholder, entrySuggestion, textListConfig, type TextListBlock } from './text-list';

const PER_ENTRY = {
    enabled: true,
    mode: 'per-entry',
    text: 'One look per entry.',
    lists: [],
    entries: [
        { text: 'Your eyes', lists: ['eyes'] },
        { lists: ['hair', 'voice'], templates: ['{hair}, {voice}'] }
    ]
} as const;

function block(overrides: Record<string, unknown> = {}): unknown {
    return { type: 'text-list', count: 2, placeholders: ['a', 'b'], bind: 'look', suggestion: PER_ENTRY, ...overrides };
}

const issues = (input: unknown) => textListConfig.safeParse(input).error?.issues ?? [];

describe('text-list suggestions', () => {
    it('accepts one suggestion per fixed entry, with no shared lists', () => {
        expect(issues(block())).toEqual([]);
    });

    it('still needs shared lists in "same" mode (the default)', () => {
        const same = issues(block({ suggestion: { enabled: true, lists: [] } }));
        expect(same[0]).toMatchObject({ path: ['suggestion', 'lists'] });
    });

    it('flags "Different per entry" on a list players can add entries to', () => {
        const found = issues(block({ growable: true, max: 4 }));
        expect(found.map((issue) => issue.path)).toEqual([['suggestion', 'mode']]);
        expect(found[0].message).toContain('same suggestion for every entry');
    });

    it('flags a per-entry suggestion count that does not match the entries', () => {
        expect(issues(block({ count: 3 })).map((issue) => issue.path)).toEqual([['suggestion', 'entries']]);
    });

    it('ignores the mode rules while the suggestion is off', () => {
        expect(issues(block({ growable: true, suggestion: { ...PER_ENTRY, enabled: false } }))).toEqual([]);
    });

    it('checks each entry template against that entry lists', () => {
        const entries = [{ lists: ['eyes'], templates: ['{hair}'] }, { lists: [] }];
        const found = issues(block({ suggestion: { ...PER_ENTRY, entries } }));
        expect(found[0]).toMatchObject({ path: ['suggestion', 'entries', 0, 'templates', 0] });
    });

    it('gives each entry its own suggestion and prompt as placeholder', () => {
        const config = textListConfig.parse(block());
        expect(entrySuggestion(config, 1)?.lists).toEqual(['hair', 'voice']);
        expect(entryPlaceholder(config, 0)).toBe('Your eyes');
        expect(entryPlaceholder(config, 1)).toBe('b');
    });

    it('shares one suggestion in "same" mode, and none when off', () => {
        const same = { enabled: true, lists: ['eyes'] };
        const config = textListConfig.parse(block({ suggestion: same })) as TextListBlock;
        expect(entrySuggestion(config, 0)).toBe(entrySuggestion(config, 1));
        expect(entryPlaceholder(config, 0)).toBe('a');
        const off = textListConfig.parse(block({ suggestion: { ...same, enabled: false } }));
        expect(entrySuggestion(off, 0)).toBeUndefined();
    });
});
