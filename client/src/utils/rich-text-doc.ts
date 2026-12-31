import { Extension, Mark, Node, type Extensions } from '@tiptap/core';
import { Fragment, Slice, type Node as DocNode, type Schema } from '@tiptap/pm/model';
import { isVariablePath } from './markdown-edit';
import type { MarkdownToken, Marks } from './markdown-tokens';

// The rich text editor's document: one paragraph per line, holding text and variables that may be bold or italic, and
// nothing else (utils/markup.ts). Only the lazily loaded editor imports this, so Tiptap stays out of the main bundle.

const Doc = Node.create({ name: 'doc', topNode: true, content: 'paragraph+' });

const Text = Node.create({ name: 'text', group: 'inline' });

const Paragraph = Node.create({
    name: 'paragraph',
    content: 'inline*',
    parseHTML: () => [{ tag: 'p' }],
    renderHTML: () => ['p', 0]
});

/** Only read from pasted HTML (`<br>`); it becomes a new paragraph right away. */
const LineBreak = Node.create({
    name: 'lineBreak',
    group: 'inline',
    inline: true,
    parseHTML: () => [{ tag: 'br' }],
    renderHTML: () => ['br']
});

/** A `{{bind.path}}` variable, shown as a chip. */
const Variable = Node.create({
    name: 'variable',
    group: 'inline',
    inline: true,
    atom: true,
    addAttributes: () => ({
        path: {
            default: '',
            parseHTML: (element: HTMLElement) => element.getAttribute('data-variable-chip'),
            renderHTML: ({ path }: Record<string, unknown>) => ({ 'data-variable-chip': path })
        }
    }),
    parseHTML: () => [
        {
            tag: 'span[data-variable-chip]',
            getAttrs: (element) => (isVariablePath(element.getAttribute('data-variable-chip') ?? '') ? null : false)
        }
    ],
    renderHTML: ({ node, HTMLAttributes }) => ['span', { ...HTMLAttributes, class: 'px-1.5' }, String(node.attrs.path)]
});

const Bold = Mark.create({
    name: 'bold',
    parseHTML: () => [
        { tag: 'strong' },
        // Google Docs wraps what it copies in a <b> that isn't bold.
        { tag: 'b', getAttrs: (element) => (element.style.fontWeight === 'normal' ? false : null) },
        { style: 'font-weight', getAttrs: (value) => (/^(bold(er)?|[6-9]\d{2})$/.test(value) ? null : false) }
    ],
    renderHTML: () => ['strong', 0]
});

const Italic = Mark.create({
    name: 'italic',
    parseHTML: () => [{ tag: 'em' }, { tag: 'i' }, { style: 'font-style=italic' }],
    renderHTML: () => ['em', 0]
});

/** Shift+Enter and Ctrl+Enter are line breaks like Enter; underline doesn't exist here. */
const Keys = Extension.create({
    name: 'richTextKeys',
    priority: 1000,
    addKeyboardShortcuts() {
        const split = () => this.editor.commands.splitBlock();
        return { 'Shift-Enter': split, 'Mod-Enter': split, 'Mod-u': () => true };
    }
});

export const RICH_TEXT_EXTENSIONS: Extensions = [Doc, Paragraph, Text, LineBreak, Variable, Bold, Italic, Keys];

export function editorMarks(schema: Schema, marks: Marks) {
    return [
        ...(marks.bold ? [schema.marks.bold.create()] : []),
        ...(marks.italic ? [schema.marks.italic.create()] : [])
    ];
}

/** The paragraphs that show `tokens`. */
export function tokensToContent(schema: Schema, tokens: readonly MarkdownToken[]): Fragment {
    const lines: DocNode[][] = [[]];
    for (const token of tokens) {
        const line = lines[lines.length - 1];
        const marks = editorMarks(schema, token);
        if (token.kind === 'break') lines.push([]);
        else if (token.kind === 'variable') line.push(schema.nodes.variable.create({ path: token.text }, null, marks));
        else line.push(schema.text(token.text, marks));
    }
    // `Fragment.from` joins neighboring text with the same marks.
    return Fragment.from(lines.map((line) => schema.nodes.paragraph.create(null, Fragment.fromArray(line))));
}

/** The tokens a document, or a part of one, stands for. */
export function contentToTokens(content: Fragment): MarkdownToken[] {
    const tokens: MarkdownToken[] = [];
    let first = true;
    content.descendants((node) => {
        const marks = {
            bold: node.marks.some((mark) => mark.type.name === 'bold'),
            italic: node.marks.some((mark) => mark.type.name === 'italic')
        };
        if (node.type.name === 'paragraph') {
            if (!first) tokens.push({ kind: 'break', text: '\n', ...marks });
            first = false;
        } else if (node.isText) {
            for (const char of (node.text ?? '').split('')) {
                tokens.push({ kind: /[\r\n]/.test(char) ? 'break' : 'char', text: char, ...marks });
            }
        } else if (node.type.name === 'variable') {
            tokens.push({ kind: 'variable', text: String(node.attrs.path), ...marks });
        } else tokens.push({ kind: 'break', text: '\n', ...marks });
    });
    return tokens;
}

/** Tokens as pasted content: its first and last lines join the lines around the cursor. */
export function tokensToSlice(schema: Schema, tokens: readonly MarkdownToken[]): Slice {
    return tokens.length ? new Slice(tokensToContent(schema, tokens), 1, 1) : Slice.empty;
}

/** The document position after `index` tokens. */
export function indexToPosition(tokens: readonly MarkdownToken[], index: number): number {
    return tokens.slice(0, index).reduce((position, token) => position + (token.kind === 'break' ? 2 : 1), 1);
}

/** How many tokens come before a document position. */
export function positionToIndex(tokens: readonly MarkdownToken[], position: number): number {
    let at = 1;
    let index = 0;
    while (index < tokens.length && at < position) {
        at += tokens[index].kind === 'break' ? 2 : 1;
        index += 1;
    }
    return index;
}
