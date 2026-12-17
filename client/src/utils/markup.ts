/**
 * The tiny markup world text may use: `**bold**`, `_italic_` and line breaks. Parsed into nodes that
 * a component renders as elements, so world text is never treated as HTML.
 */
export type MarkupNode =
    | { type: 'text'; text: string }
    | { type: 'strong'; children: MarkupNode[] }
    | { type: 'em'; children: MarkupNode[] }
    | { type: 'break' };

type Closer = '**' | '_' | null;

interface ParseState {
    nodes: MarkupNode[];
    /** Index just past the closing marker, or the end of the text. */
    end: number;
    closed: boolean;
}

const WORD = /[\p{L}\p{N}]/u;

function isWordChar(char: string | undefined): boolean {
    return char !== undefined && WORD.test(char);
}

/** `_` opens italics only at the start of a word, so `snake_case` stays as written. */
function opensItalic(text: string, index: number): boolean {
    return !isWordChar(text[index - 1]) && text[index + 1] !== undefined && !/\s/.test(text[index + 1]);
}

function closesItalic(text: string, index: number): boolean {
    return !isWordChar(text[index + 1]) && index > 0 && !/\s/.test(text[index - 1]);
}

function pushText(nodes: MarkupNode[], text: string) {
    if (!text) return;
    const last = nodes[nodes.length - 1];
    if (last?.type === 'text') last.text += text;
    else nodes.push({ type: 'text', text });
}

function parseFrom(text: string, start: number, closer: Closer): ParseState {
    const nodes: MarkupNode[] = [];
    let index = start;

    while (index < text.length) {
        const char = text[index];

        if (char === '*' && text[index + 1] === '*') {
            if (closer === '**') return { nodes, end: index + 2, closed: true };
            const inner = parseFrom(text, index + 2, '**');
            if (inner.closed && inner.nodes.length) {
                nodes.push({ type: 'strong', children: inner.nodes });
                index = inner.end;
            } else {
                pushText(nodes, '**');
                index += 2;
            }
            continue;
        }

        if (char === '_') {
            if (closer === '_' && closesItalic(text, index)) return { nodes, end: index + 1, closed: true };
            if (closer !== '_' && opensItalic(text, index)) {
                const inner = parseFrom(text, index + 1, '_');
                if (inner.closed && inner.nodes.length) {
                    nodes.push({ type: 'em', children: inner.nodes });
                    index = inner.end;
                    continue;
                }
            }
            pushText(nodes, '_');
            index += 1;
            continue;
        }

        if (char === '\n') {
            nodes.push({ type: 'break' });
            index += 1;
            continue;
        }

        pushText(nodes, char);
        index += 1;
    }

    return { nodes, end: text.length, closed: false };
}

/** Parses world text into nodes. Unclosed markers stay as plain text. */
export function parseMarkup(text: string): MarkupNode[] {
    return parseFrom(text.replace(/\r\n?/g, '\n'), 0, null).nodes;
}

/** The text without its markup, e.g. for a title attribute. */
export function plainText(nodes: MarkupNode[]): string {
    return nodes
        .map((node) => {
            if (node.type === 'text') return node.text;
            if (node.type === 'break') return '\n';
            return plainText(node.children);
        })
        .join('');
}
