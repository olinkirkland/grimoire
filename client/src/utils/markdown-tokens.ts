import { parseMarkup, type MarkupNode } from './markup';

// World text as a flat list of tokens, each knowing its marks, plus every place in the text that lies between two of
// them. `utils/markup.ts` alone decides what the markup means; this only finds out where in the text each node is.

export type TextMark = 'bold' | 'italic';
export type Marks = Record<TextMark, boolean>;

/** One UTF-16 unit of text, one line break (`\n`) or one variable (`text` is its bind path). */
export interface MarkdownToken extends Marks {
    kind: 'char' | 'break' | 'variable';
    text: string;
}

/** A place in the text that is not inside a marker or a token: `index` tokens come before it. */
export interface MarkdownSpot extends Marks {
    offset: number;
    index: number;
}

export interface ReadMarkdown {
    text: string;
    tokens: MarkdownToken[];
    /** In order. Around a marker, several share one index. */
    spots: MarkdownSpot[];
}

export const MARKERS: Record<TextMark, string> = { bold: '**', italic: '_' };
export const NO_MARKS: Marks = { bold: false, italic: false };

export function marksOf({ bold, italic }: Marks): Marks {
    return { bold, italic };
}

export function sameMarks(a: Marks, b: Marks): boolean {
    return a.bold === b.bold && a.italic === b.italic;
}

/** Reads text into tokens. The nodes hold everything but the markers, so walking them finds every offset. */
export function readMarkdown(text: string): ReadMarkdown {
    const tokens: MarkdownToken[] = [];
    const spots: MarkdownSpot[] = [];
    let offset = 0;

    const addSpot = (marks: Marks) => spots.push({ ...marks, offset, index: tokens.length });
    function addToken(kind: MarkdownToken['kind'], value: string, length: number, marks: Marks) {
        tokens.push({ ...marks, kind, text: value });
        offset += length;
        addSpot(marks);
    }
    function walk(nodes: MarkupNode[], marks: Marks) {
        for (const node of nodes) {
            if (node.type === 'text') {
                for (const char of node.text.split('')) addToken('char', char, 1, marks);
            } else if (node.type === 'break') {
                addToken('break', '\n', text.startsWith('\r\n', offset) ? 2 : 1, marks);
            } else if (node.type === 'variable') {
                addToken('variable', node.path, text.indexOf('}}', offset) + 2 - offset, marks);
            } else {
                const mark = node.type === 'strong' ? 'bold' : 'italic';
                const inner = { ...marks, [mark]: true };
                offset += MARKERS[mark].length;
                addSpot(inner);
                walk(node.children, inner);
                offset += MARKERS[mark].length;
                addSpot(marks);
            }
        }
    }

    addSpot(NO_MARKS);
    walk(parseMarkup(text), NO_MARKS);
    return { text, tokens, spots };
}

/** Whether a token shows nothing in italics (a space): its italic mark is ignored, since `_` can't stand next to it. */
export function isSpace(token: MarkdownToken): boolean {
    return token.kind === 'break' || (token.kind === 'char' && /\s/.test(token.text));
}

/** Whether two tokens look the same: marks on a line break and italics on a space show nothing. */
export function sameToken(a: MarkdownToken, b: MarkdownToken): boolean {
    if (a.kind !== b.kind || a.text !== b.text) return false;
    if (a.kind === 'break') return true;
    return a.bold === b.bold && (a.italic === b.italic || isSpace(a));
}

export function sameTokens(a: readonly MarkdownToken[], b: readonly MarkdownToken[]): boolean {
    return a.length === b.length && a.every((token, index) => sameToken(token, b[index]));
}

/** The last place that passes `test`. */
export function lastSpot(source: ReadMarkdown, test: (spot: MarkdownSpot) => boolean): MarkdownSpot | undefined {
    return source.spots.filter(test).pop();
}

/** The place where a selection starts: the last one at or before `offset`. */
export function spotBefore(source: ReadMarkdown, offset: number): MarkdownSpot {
    return lastSpot(source, (spot) => spot.offset <= offset) ?? source.spots[0];
}

/** The place where a selection ends: the first one at or after `offset`. */
export function spotAfter(source: ReadMarkdown, offset: number): MarkdownSpot {
    return source.spots.find((spot) => spot.offset >= offset) ?? source.spots[source.spots.length - 1];
}

/** The offsets of a selection of tokens, without the markers around it. */
export function offsetsOf(source: ReadMarkdown, from: number, to: number): { start: number; end: number } {
    const start = lastSpot(source, (spot) => spot.index === from)?.offset ?? source.text.length;
    if (from === to) return { start, end: start };
    return { start, end: source.spots.find((spot) => spot.index === to)?.offset ?? source.text.length };
}

/** The offset of a text cursor after `index` tokens, on the side of the markers where text gets `marks`. */
export function cursorOffset(source: ReadMarkdown, index: number, marks: Marks): number {
    const spots = source.spots.filter((spot) => spot.index === index);
    return (spots.find((spot) => sameMarks(spot, marks)) ?? spots[spots.length - 1])?.offset ?? source.text.length;
}
