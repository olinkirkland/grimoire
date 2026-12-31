import testWorld from '@/worlds/test-world.json';
import { describe, expect, it } from 'vitest';
import { insertVariable, isVariablePath, selectionMarks, toggleMark, toggleMarkers } from './markdown-edit';
import { lastSpot, NO_MARKS, readMarkdown, sameTokens, type MarkdownToken } from './markdown-tokens';
import { mergeMarkdown, writeMarkdown } from './markdown-write';

const SAMPLES = [
    '',
    'Plain.',
    'one\ntwo\n\n\nthree\n',
    'one\r\ntwo\r\n',
    '**a** _b_ **_c_** _**d**_',
    '**a**_**b**_ and **a****b**',
    'A {{heritage.name}} and {{ stats.brawn }}, not {{x y}} or {single}',
    '**{{a.b}}** _{{c}}_',
    'snake_case, 2 * 3 ** 4, a **b, _c, ****, __, {{',
    '**two\nlines** and _more\nlines_',
    '**a _b **c** d_ e**'
];

/** Every body in the default world. */
function bodies(value: unknown): string[] {
    if (Array.isArray(value)) return value.flatMap(bodies);
    if (typeof value !== 'object' || value === null) return [];
    return Object.entries(value).flatMap(([key, child]) =>
        key === 'body' && typeof child === 'string' ? [child] : bodies(child)
    );
}

function chars(text: string, marks: Partial<MarkdownToken> = {}): MarkdownToken[] {
    return text.split('').map((char) => ({ kind: 'char', text: char, bold: false, italic: false, ...marks }));
}

/** Replaces tokens as an edit in the rich text editor does. */
function edit(text: string, from: number, to: number, insert: MarkdownToken[] = []) {
    const source = readMarkdown(text);
    return mergeMarkdown(source, [...source.tokens.slice(0, from), ...insert, ...source.tokens.slice(to)]).text;
}

/** Toggles a mark on the part of the text between `[` and `]`, and shows the new selection the same way. */
function toggled(marked: string, mark: 'bold' | 'italic'): string | null {
    const start = marked.indexOf('[');
    const end = marked.indexOf(']') - 1;
    const result = toggleMark({ text: marked.replace('[', '').replace(']', ''), start, end }, mark);
    if (!result) return null;
    return `${result.text.slice(0, result.start)}[${result.text.slice(result.start, result.end)}]${result.text.slice(result.end)}`;
}

describe('reading and writing markdown', () => {
    it.each([...SAMPLES, ...bodies(testWorld)])('keeps %j byte for byte when nothing changed', (text) => {
        const source = readMarkdown(text);
        expect(mergeMarkdown(source, structuredClone(source.tokens)).text).toBe(text);
        // Each token is found where its offset says.
        expect(source.spots[source.spots.length - 1].offset).toBe(text.length);
        for (const [index, token] of source.tokens.entries()) {
            const before = lastSpot(source, (spot) => spot.index === index)?.offset ?? -1;
            const written = token.kind === 'variable' ? '{{' : token.text;
            expect(text.slice(before).replace(/^\r\n/, '\n').startsWith(written)).toBe(true);
        }
    });

    it.each(bodies(testWorld))('writes %j from scratch without changing it', (text) => {
        expect(writeMarkdown(readMarkdown(text).tokens)).toBe(text);
    });

    it('never loses or adds a word, whatever an edit does to the markers', () => {
        let seed = 7;
        const random = (below: number) => (seed = (seed * 48271) % 2147483647) % below;
        for (let round = 0; round < 3000; round += 1) {
            const text = SAMPLES[random(SAMPLES.length)];
            const source = readMarkdown(text);
            const from = random(source.tokens.length + 1);
            const to = from + random(source.tokens.length - from + 1);
            const marks = { bold: random(2) === 1, italic: false };
            const wanted = [...source.tokens.slice(0, from), ...chars('x y', marks), ...source.tokens.slice(to)];
            const result = mergeMarkdown(source, wanted).text;
            const letters = (value: string) => value.replace(/[^a-z0-9]/gi, '');
            const expected = wanted.map((token) => token.text).join('');
            expect(letters(result), `${text} -> ${expected}`).toBe(letters(expected));
        }
    });
});

describe('editing around markers', () => {
    it('changes only the text around the edit', () => {
        expect(edit('_**a**_ {{ x }} b', 3, 3, chars('!'))).toBe('_**a**_ {{ x }}! b');
        expect(edit('_**a**_ **_b_**', 1, 1, chars('c', { bold: true, italic: true }))).toBe('_**ac**_ **_b_**');
        expect(edit('a\r\nb', 3, 3, chars('c'))).toBe('a\r\nbc');
        expect(edit('a **b** c', 2, 3)).toBe('a  c');
        expect(edit('_a b_', 0, 1)).toBe(' _b_');
    });

    it('joins italics typed after a space', () => {
        expect(edit('_a_ ', 2, 2, chars('b', { italic: true }))).toBe('_a b_');
    });

    it('keeps typed markers as typed, even when they start to mean something', () => {
        expect(edit('**a*', 4, 4, chars('*'))).toBe('**a**');
        expect(edit('_private_', 7, 7, chars('t'))).toBe('_private_t');
        expect(edit('a _b_', 1, 2)).toBe('a_b_');
    });

    it('drops italics in the middle of a word instead of showing underscores', () => {
        const source = readMarkdown('snake');
        const wanted = source.tokens.map((token, index) => ({ ...token, italic: index === 1 || index === 2 }));
        expect(mergeMarkdown(source, wanted).text).toBe('snake');
    });

    it('ignores italics on spaces, which the markup can not hold', () => {
        const tokens = chars('a ', { italic: true });
        expect(writeMarkdown(tokens)).toBe('_a_ ');
        expect(sameTokens(readMarkdown('_a_ ').tokens, tokens)).toBe(true);
    });
});

describe('toolbar edits', () => {
    it('turns bold and italic on and off and keeps the selection', () => {
        expect(toggled('a [word] b', 'bold')).toBe('a **[word]** b');
        expect(toggled('a **[word]** b', 'bold')).toBe('a [word] b');
        expect(toggled('a [**word**] b', 'bold')).toBe('a [word] b');
        expect(toggled('a [word ]b', 'italic')).toBe('a _[word]_ b');
        expect(toggled('**one [two] three**', 'bold')).toMatch(/^\*\*one ?\*\* ?\[two\] ?\*\* ?three\*\*$/);
        expect(toggled('[a **b** c]', 'italic')).toBe('_[a **b** c]_');
    });

    it('formats each line when several are selected', () => {
        expect(toggled('[one\n\ntwo]', 'bold')).toBe('**[one**\n\n**two]**');
    });

    it('refuses what the markup can not express', () => {
        expect(toggled('sn[ak]e', 'italic')).toBeNull();
        expect(toggled('a[ ]b', 'bold')).toBeNull();
    });

    it('works on markers at the text cursor in Markdown mode', () => {
        const at = (text: string, start: number) => ({ text, start, end: start });
        expect(toggleMarkers(at('a ', 2), 'bold')).toEqual(at('a ****', 4));
        expect(toggleMarkers(at('a ****', 4), 'bold')).toEqual(at('a ', 2));
        expect(toggleMarkers(at('**ab**', 4), 'bold')).toEqual(at('**ab**', 6));
        expect(toggleMarkers(at('__', 1), 'italic')).toEqual(at('', 0));
    });

    it('tells which marks a selection or the text cursor has', () => {
        expect(selectionMarks({ text: '**a _b_**', start: 0, end: 9 })).toEqual({ bold: true, italic: false });
        expect(selectionMarks({ text: '**a**', start: 3, end: 3 })).toEqual({ bold: true, italic: false });
        expect(selectionMarks({ text: '**a**', start: 5, end: 5 })).toEqual(NO_MARKS);
    });

    it('inserts a variable at the cursor or over the selection', () => {
        const at = (text: string, offset: number) => ({ text, start: offset, end: offset });
        expect(insertVariable(at('**a **', 4), 'x.y')).toEqual(at('**a {{x.y}}**', 11));
        expect(insertVariable(at('a ', 2), 'x', { bold: true, italic: false })).toEqual(at('a **{{x}}**', 9));
        expect(insertVariable({ text: 'a bc d', start: 2, end: 4 }, 'x')).toEqual(at('a {{x}} d', 7));
        expect(insertVariable(at('a ', 2), 'Two words', NO_MARKS)).toEqual(at('a {{Two words}}', 15));
        expect(isVariablePath('heritage.name')).toBe(true);
        for (const path of ['', 'Two words', 'a..b', 'x}} {{y', ' a']) expect(isVariablePath(path), path).toBe(false);
    });
});
