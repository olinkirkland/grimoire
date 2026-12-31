import { parseMarkup } from './markup';
import {
    cursorOffset,
    isSpace,
    MARKERS,
    marksOf,
    NO_MARKS,
    offsetsOf,
    readMarkdown,
    sameTokens,
    spotAfter,
    spotBefore,
    type Marks,
    type TextMark
} from './markdown-tokens';
import { mergeMarkdown } from './markdown-write';

/** Text and the selection in it, as offsets (a text cursor when they are the same). */
export interface TextSelectionState {
    text: string;
    start: number;
    end: number;
}

/** Whether `path` can be a variable, `{{path}}`. */
export function isVariablePath(path: string): boolean {
    const [node, ...rest] = parseMarkup(`{{${path}}}`);
    return rest.length === 0 && node?.type === 'variable' && node.path === path;
}

/** The marks of a selection (those all of its text has), or those typing at the text cursor would get. */
export function selectionMarks({ text, start, end }: TextSelectionState): Marks {
    const source = readMarkdown(text);
    if (start === end) return marksOf(spotBefore(source, start));
    const words = source.tokens
        .slice(spotBefore(source, start).index, spotAfter(source, end).index)
        .filter((token) => !isSpace(token));
    const all = (mark: TextMark) => words.length > 0 && words.every((token) => token[mark]);
    return { bold: all('bold'), italic: all('italic') };
}

/**
 * Turns a mark on for the selected text, or off when all of it has it. Null when that changes nothing: nothing but
 * spaces is selected, or the markup can't express it (italics in the middle of a word).
 */
export function toggleMark(state: TextSelectionState, mark: TextMark): TextSelectionState | null {
    const source = readMarkdown(state.text);
    let from = spotBefore(source, state.start).index;
    let to = spotAfter(source, state.end).index;
    while (from < to && isSpace(source.tokens[from])) from += 1;
    while (from < to && isSpace(source.tokens[to - 1])) to -= 1;
    if (from === to) return null;

    const on = !selectionMarks(state)[mark];
    const wanted = source.tokens.map((token, index) =>
        index >= from && index < to ? { ...token, [mark]: on } : token
    );
    const { text } = mergeMarkdown(source, wanted);
    const result = readMarkdown(text);
    if (text === state.text || !sameTokens(result.tokens, wanted)) return null;
    return { text, ...offsetsOf(result, from, to) };
}

/** Markdown mode, nothing selected: puts a pair of markers around the text cursor, removes an empty pair, or leaves the marked text. */
export function toggleMarkers({ text, start }: TextSelectionState, mark: TextMark): TextSelectionState {
    const marker = MARKERS[mark];
    const at = (offset: number) => ({ start: offset, end: offset });
    const before = text.slice(0, start);
    const after = text.slice(start);
    if (after.startsWith(marker)) {
        if (selectionMarks({ text, start, end: start })[mark]) return { text, ...at(start + marker.length) };
        if (before.endsWith(marker)) {
            const left = start - marker.length;
            return { text: text.slice(0, left) + after.slice(marker.length), ...at(left) };
        }
    }
    return { text: before + marker + marker + after, ...at(start + marker.length) };
}

/**
 * Puts `{{path}}` in place of the selection, with `marks` or else the marks of the text it replaces. A path that can't be
 * a variable goes in as the text it is.
 */
export function insertVariable(state: TextSelectionState, path: string, marks?: Marks): TextSelectionState {
    const { text, start, end } = state;
    const raw = `{{${path}}}`;
    if (start === end && !marks) {
        const cursor = start + raw.length;
        return { text: text.slice(0, start) + raw + text.slice(end), start: cursor, end: cursor };
    }
    const source = readMarkdown(text);
    const from = spotBefore(source, start).index;
    const to = spotAfter(source, end).index;
    const wanted = marks ?? marksOf(source.tokens[from] ?? NO_MARKS);
    const added = readMarkdown(raw).tokens.map((token) => ({ ...token, ...wanted }));
    const merged = mergeMarkdown(source, [...source.tokens.slice(0, from), ...added, ...source.tokens.slice(to)]);
    const result = readMarkdown(merged.text);
    const cursor = merged.editEnd ?? cursorOffset(result, from + added.length, wanted);
    return { text: merged.text, start: cursor, end: cursor };
}
