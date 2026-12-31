import {
    isSpace,
    lastSpot,
    MARKERS,
    NO_MARKS,
    readMarkdown,
    sameMarks,
    sameToken,
    sameTokens,
    type MarkdownSpot,
    type MarkdownToken,
    type Marks,
    type ReadMarkdown,
    type TextMark
} from './markdown-tokens';

// Writes edited tokens back to text. An edit changes only the text around it; the rest keeps its exact spelling
// (`_**a**_` or `**_a_**`, `{{ a }}` or `{{a}}`), and every result is read again to check that it means the same.

/** The marks each token is written with: none on line breaks, italics on a space only between italic words. */
function writtenMarks(tokens: readonly MarkdownToken[]): Marks[] {
    let italicBefore = false;
    return tokens.map((token, index) => {
        if (token.kind === 'break') {
            italicBefore = false;
            return NO_MARKS;
        }
        if (isSpace(token)) {
            const next = tokens.slice(index).find((other) => other.kind === 'break' || !isSpace(other));
            italicBefore = italicBefore && next !== undefined && next.kind !== 'break' && next.italic;
        } else italicBefore = token.italic;
        return { bold: token.bold, italic: italicBefore };
    });
}

/** Writes tokens as text, without checking that it reads back the same. */
export function writeMarkdown(tokens: readonly MarkdownToken[]): string {
    const marks = writtenMarks(tokens);
    const open: TextMark[] = [];
    let text = '';

    const closeFrom = (level: number) => {
        while (open.length > level) text += MARKERS[open.pop() as TextMark];
    };
    const runLength = (mark: TextMark, from: number) => {
        const end = marks.findIndex((other, index) => index > from && !other[mark]);
        return (end === -1 ? marks.length : end) - from;
    };

    tokens.forEach((token, index) => {
        const unwanted = open.findIndex((mark) => !marks[index][mark]);
        if (unwanted !== -1) closeFrom(unwanted);
        // The mark that lasts longer goes outside. Italics never open on a space.
        const missing = (['bold', 'italic'] as const)
            .filter((mark) => marks[index][mark] && !open.includes(mark) && !(mark === 'italic' && isSpace(token)))
            .sort((a, b) => runLength(b, index) - runLength(a, index));
        for (const mark of missing) {
            text += MARKERS[mark];
            open.push(mark);
        }
        text += rawText(token);
    });
    closeFrom(0);
    return text;
}

function rawText(token: MarkdownToken): string {
    return token.kind === 'variable' ? `{{${token.text}}}` : token.text;
}

/** Writes tokens, dropping the italics the markup can't express (in the middle of a word). */
function writeWhatFits(tokens: readonly MarkdownToken[]): string {
    let wanted = [...tokens];
    for (;;) {
        const text = writeMarkdown(wanted);
        const read = readMarkdown(text).tokens;
        if (sameTokens(read, wanted)) return text;
        // The first difference is a `_` left as text, right at (or after) the italics it belongs to.
        let at = wanted.findIndex((token, index) => !read[index] || !sameToken(token, read[index]));
        if (at === -1) return text;
        if (!wanted[at].italic) at -= 1;
        if (!wanted[at]?.italic) return text;
        let from = at;
        let to = at;
        while (wanted[from - 1]?.italic) from -= 1;
        while (wanted[to + 1]?.italic) to += 1;
        wanted = wanted.map((token, index) => (index >= from && index <= to ? { ...token, italic: false } : token));
    }
}

export interface MergedMarkdown {
    text: string;
    /** Where the changed part ends in `text`, when it was put in as it was typed. */
    editEnd: number | null;
}

const plain = (spot: Marks) => !spot.bold && !spot.italic;

/**
 * The text for `wanted`, made from the text it was before the edit. Typed markers (`**`, `_`, `{{`) go in as they are,
 * so the result may read differently than `wanted`: the caller shows it as read.
 */
export function mergeMarkdown(source: ReadMarkdown, wanted: readonly MarkdownToken[]): MergedMarkdown {
    const old = source.tokens;
    if (sameTokens(old, wanted)) return { text: source.text, editEnd: null };

    // The tokens from `from` on, up to `after` tokens before the end, changed.
    let from = 0;
    while (from < old.length && from < wanted.length && sameToken(old[from], wanted[from])) from += 1;
    let after = 0;
    const most = Math.min(old.length, wanted.length) - from;
    while (after < most && sameToken(old[old.length - 1 - after], wanted[wanted.length - 1 - after])) after += 1;

    const changed = wanted.slice(from, wanted.length - after);
    const raw = changed.map(rawText).join('');
    const splice = (a: MarkdownSpot, b: MarkdownSpot, text: string) =>
        source.text.slice(0, a.offset) + text + source.text.slice(b.offset);
    const fits = (text: string) => sameTokens(readMarkdown(text).tokens, wanted);

    // Each pair of places the change can go between, those that keep the most markers first
    const starts = source.spots.filter((spot) => spot.index === from);
    const ends = source.spots.filter((spot) => spot.index === old.length - after);
    const places = starts
        .flatMap((a) => ends.filter((b) => b.offset >= a.offset).map((b) => [a, b] as const))
        .sort(([a, b], [c, d]) => b.offset - a.offset - (d.offset - c.offset));

    for (const [a, b] of places) {
        const text = splice(a, b, raw);
        if (fits(text)) return { text, editEnd: null };
    }

    // Written anew between two places outside any markers, `from` and `after` at most
    const rewrite = (first: number, last: number) => {
        const a = lastSpot(source, (spot) => plain(spot) && spot.index <= first);
        const b = source.spots.find((spot) => plain(spot) && spot.index >= old.length - last);
        if (!a || !b || b.offset < a.offset) return null;
        return splice(a, b, writeMarkdown(wanted.slice(a.index, wanted.length - (old.length - b.index))));
    };
    // Italics next to other italics join them: `_a b_`, not `_a_ _b_`
    let joinFrom = from;
    let joinAfter = after;
    if (changed.some((token) => token.italic && !isSpace(token))) {
        const joins = (token?: MarkdownToken) => token && token.kind !== 'break' && (token.italic || isSpace(token));
        while (joins(wanted[joinFrom - 1])) joinFrom -= 1;
        while (joins(wanted[wanted.length - joinAfter])) joinAfter -= 1;
    }
    const written = writeMarkdown(changed);
    const candidates = [
        joinFrom !== from || joinAfter !== after ? rewrite(joinFrom, joinAfter) : null,
        ...places.map(([a, b]) => splice(a, b, written)),
        rewrite(from, after),
        writeMarkdown(wanted)
    ];
    const text = candidates.find((candidate) => candidate !== null && fits(candidate));
    if (text !== undefined && text !== null) return { text, editEnd: null };

    // Nothing reads back the same: typed markers, or an edit that breaks the ones around it.
    const place = places.find(
        ([a, b]) =>
            sameMarks(a, b) && changed.every((token) => sameToken(token, { ...token, bold: a.bold, italic: a.italic }))
    );
    if (place) return { text: splice(...place, raw), editEnd: place[0].offset + raw.length };
    return { text: writeWhatFits(wanted), editEnd: null };
}
