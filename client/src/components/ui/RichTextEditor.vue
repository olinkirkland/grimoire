<template>
    <div ref="host" class="rich-text-editor"></div>
</template>

<script setup lang="ts">
import type { TextSelectionState } from '@/utils/markdown-edit';
import {
    cursorOffset,
    marksOf,
    offsetsOf,
    readMarkdown,
    sameTokens,
    spotAfter,
    spotBefore,
    type Marks,
    type TextMark
} from '@/utils/markdown-tokens';
import { mergeMarkdown, writeMarkdown } from '@/utils/markdown-write';
import {
    contentToTokens,
    editorMarks,
    indexToPosition,
    positionToIndex,
    RICH_TEXT_EXTENSIONS,
    tokensToContent,
    tokensToSlice
} from '@/utils/rich-text-doc';
import { Editor } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import { onBeforeUnmount, onMounted, ref, watchEffect } from 'vue';

// The Tiptap editor of MarkdownField, loaded on demand. It shows markdown as rich text and hands back markdown: the
// text it was given with only the edited part changed, so text nobody edits keeps every character. Typed or pasted
// markup (`**a**`, `{{a.b}}`) turns into what it means at once. `initial` is read once; after that, `load` puts in new
// text without an event.
const props = defineProps<{ initial: TextSelectionState; label: string; invalid?: boolean }>();
const emit = defineEmits<{
    /** The text was edited here. */
    change: [state: TextSelectionState, marks: Marks];
    /** The selection moved, or the marks that typing would get changed. */
    select: [state: TextSelectionState, marks: Marks];
    blur: [];
}>();

const host = ref<HTMLElement | null>(null);
let editor: Editor | null = null;
let source = readMarkdown(props.initial.text);
let loading = false;

/** Shows `text` with its selection (offsets in the text). */
function load({ text, start, end }: TextSelectionState) {
    source = readMarkdown(text);
    if (!editor) return;
    const { tr, schema } = editor.state;
    const from = spotBefore(source, start);
    const to = start === end ? from : spotAfter(source, end);
    tr.replaceWith(0, tr.doc.content.size, tokensToContent(schema, source.tokens));
    const position = (index: number) => indexToPosition(source.tokens, index);
    tr.setSelection(TextSelection.create(tr.doc, position(from.index), position(to.index)));
    if (start === end) tr.setStoredMarks(editorMarks(schema, from));
    loading = true;
    editor.view.dispatch(tr);
    loading = false;
}

function currentMarks(editor: Editor): Marks {
    return { bold: editor.isActive('bold'), italic: editor.isActive('italic') };
}

function currentState(editor: Editor): TextSelectionState {
    const { from, to, empty } = editor.state.selection;
    const start = positionToIndex(source.tokens, from);
    if (!empty) return { text: source.text, ...offsetsOf(source, start, positionToIndex(source.tokens, to)) };
    const offset = cursorOffset(source, start, currentMarks(editor));
    return { text: source.text, start: offset, end: offset };
}

/** Takes over an edit: the new markdown, shown again when it reads differently than what the editor holds. */
function onEdit(editor: Editor) {
    const { doc, selection } = editor.state;
    const tokens = contentToTokens(doc.content);
    const cursor = positionToIndex(tokens, selection.to);
    const marks = currentMarks(editor);
    const { text, editEnd } = mergeMarkdown(source, tokens);
    source = readMarkdown(text);
    let hasLineBreak = false;
    doc.descendants((node) => {
        hasLineBreak ||= node.type.name === 'lineBreak';
    });
    if (hasLineBreak || !sameTokens(source.tokens, tokens)) {
        const offset = editEnd ?? cursorOffset(source, cursor, marks);
        load({ text, start: offset, end: offset });
    }
}

onMounted(() => {
    const created = new Editor({
        element: host.value,
        extensions: RICH_TEXT_EXTENSIONS,
        injectCSS: false,
        enableInputRules: false,
        enablePasteRules: false,
        editorProps: {
            attributes: {
                class: 'rich-text-editor__text px-2.5 py-2 pt-18',
                role: 'textbox',
                'aria-multiline': 'true'
            },
            // Pasted text is read as markdown, pasted HTML keeps only what markdown has, and copied text is markdown.
            clipboardTextParser: (text, _context, _plain, view) =>
                tokensToSlice(view.state.schema, readMarkdown(text).tokens),
            transformPasted: (slice, view) => tokensToSlice(view.state.schema, contentToTokens(slice.content)),
            clipboardTextSerializer: (slice) => writeMarkdown(contentToTokens(slice.content))
        },
        onTransaction: ({ editor: current, transaction }) => {
            if (loading) return;
            const before = source.text;
            if (transaction.docChanged) onEdit(current);
            if (source.text !== before) emit('change', currentState(current), currentMarks(current));
            else emit('select', currentState(current), currentMarks(current));
        },
        onBlur: () => emit('blur')
    });
    editor = created;
    load(props.initial);
    watchEffect(() => {
        created.view.dom.setAttribute('aria-label', props.label);
        created.view.dom.setAttribute('aria-invalid', String(props.invalid ?? false));
    });
});
onBeforeUnmount(() => editor?.destroy());

defineExpose({
    load,
    focus: () => editor?.view.focus(),
    /** Turns a mark on or off for what is typed next at the text cursor. */
    toggleTyping(mark: TextMark) {
        if (!editor) return;
        const marks = marksOf(currentMarks(editor));
        marks[mark] = !marks[mark];
        editor.view.dispatch(editor.state.tr.setStoredMarks(editorMarks(editor.schema, marks)));
    }
});
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

// The editable element is made by Tiptap, so it doesn't carry this component's scope attribute.
.rich-text-editor :deep(.rich-text-editor__text) {
    @include designer-input;
    min-height: 12.4rem; // The 4 rows of the text area
    resize: none;
    font-style: normal;
    white-space: break-spaces;
    overflow-wrap: anywhere;
    cursor: text;

    * {
        user-select: text;
    }

    [data-variable-chip] {
        display: inline-block;
        border-radius: 999px;
        background-color: var(--chip-fill);
        cursor: default;
    }

    .ProseMirror-selectednode {
        background-color: var(--primary);
        color: var(--background);
    }
}
</style>
