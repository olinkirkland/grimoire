<template>
    <div class="markdown-field" data-markdown-field>
        <!-- A press on the header's own padding keeps the focus where it is, like one on the toolbar. -->
        <div class="markdown-field__header p-2 pb-1.5" data-markdown-header @mousedown.self.prevent>
            <MarkdownToolbar
                :rich="rich"
                :marks="marks"
                :can-toggle="canToggle"
                :can-insert="variables !== undefined"
                @toggle="toggle"
                @variable="choosing = true"
                @switch="switchMode"
            />
        </div>
        <VariableModal
            v-if="variables"
            :open="choosing"
            :variables="variables"
            @insert="insert"
            @close="closeVariables"
        />
        <div class="markdown-field__text" @keydown="onKeydown">
            <component
                :is="RichTextEditor"
                v-if="RichTextEditor"
                v-show="rich"
                ref="editor"
                :initial="state"
                :label="label"
                :invalid="invalid"
                @change="onRichChange"
                @select="onRichSelect"
                @blur="emit('blur')"
            />
            <!-- Always here: it holds the text until the editor has loaded. A click on the label lands on it. -->
            <textarea
                v-show="!rich"
                :id="id"
                ref="area"
                class="text-input block w-full px-2.5 py-2"
                :class="{ 'text-input--code': !wantsRich }"
                rows="4"
                :value="state.text"
                :placeholder="placeholder"
                :data-field="name"
                :aria-invalid="invalid ? 'true' : undefined"
                v-bind="NO_AUTOFILL"
                @input="onInput"
                @beforeinput="onBeforeInput"
                @blur="emit('blur')"
                @click="rich && focus()"
            >
            </textarea>
        </div>
    </div>
</template>

<script lang="ts">
import { shallowRef } from 'vue';
import type Editor from './RichTextEditor.vue';

// Loaded once for all fields, on first use, so Tiptap stays out of the page's own bundle.
const RichTextEditor = shallowRef<typeof Editor | null>(null);
async function loadEditor() {
    RichTextEditor.value ??= (await import('./RichTextEditor.vue')).default;
}
</script>

<script setup lang="ts">
import { useEventListener } from '@/composables/use-event-listener';
import { useTextHistory } from '@/composables/use-text-history';
import {
    insertVariable,
    selectionMarks,
    toggleMark,
    toggleMarkers,
    type TextSelectionState
} from '@/utils/markdown-edit';
import { type Marks, type TextMark } from '@/utils/markdown-tokens';
import { NO_AUTOFILL } from '@/utils/ui/no-autofill';
import { computed, nextTick, ref, watch } from 'vue';
import MarkdownToolbar from './MarkdownToolbar.vue';
import VariableModal from './VariableModal.vue';

// A multi-line text with a toolbar, edited as rich text or as plain markdown (utils/markup.ts). The markdown is the one
// value both modes work on, and undo covers both. `update` is only emitted when the user changes the text.
const props = defineProps<{
    id: string;
    label: string;
    value: string;
    name?: string;
    placeholder?: string;
    invalid?: boolean;
    /** What the Variable button offers to insert; no button without them, where the text fills in no variables. */
    variables?: readonly string[];
}>();
const emit = defineEmits<{ update: [value: string]; blur: [] }>();

const area = ref<HTMLTextAreaElement | null>(null);
const editor = ref<InstanceType<typeof Editor> | null>(null);
const history = useTextHistory();

const atEnd = (text: string): TextSelectionState => ({ text, start: text.length, end: text.length });
const state = shallowRef(atEnd(props.value));
const marks = shallowRef<Marks>(selectionMarks(state.value));
const canToggle = computed<Marks>(() => {
    const can = (mark: TextMark) => state.value.start === state.value.end || toggleMark(state.value, mark) !== null;
    return { bold: can('bold'), italic: can('italic') };
});

// --- Modes ---

const wantsRich = ref(true);
const rich = computed(() => wantsRich.value && RichTextEditor.value !== null);

async function showEditor() {
    wantsRich.value = true;
    try {
        await loadEditor();
    } catch {
        wantsRich.value = false; // Offline, say: the text area still works, and the switch tries again
    }
}
void showEditor();

// The text area gives way to the editor once that has loaded, also in the middle of typing.
watch(rich, async () => {
    const focused = document.activeElement === area.value;
    await nextTick();
    if (focused) focus();
});

async function switchMode() {
    if (rich.value) wantsRich.value = false;
    else {
        editor.value?.load(state.value); // Before it gets focus, which reports its selection
        await showEditor();
    }
    await nextTick();
    show(state.value);
    focus();
}

/** Puts focus in the text, with the selection it had. */
function focus() {
    if (rich.value) editor.value?.focus();
    else if (area.value && document.activeElement !== area.value) {
        area.value.focus();
        area.value.setSelectionRange(state.value.start, state.value.end);
    }
}

// --- Changes ---

/** Shows a state in the mode's own field. */
function show(next: TextSelectionState) {
    state.value = next;
    if (rich.value) editor.value?.load(next);
    else if (area.value) {
        area.value.value = next.text;
        area.value.setSelectionRange(next.start, next.end);
    }
    marks.value = selectionMarks(next);
}

/** Takes over a change by the user and tells the parent. */
function commit(next: TextSelectionState, typing: boolean) {
    const before = state.value;
    state.value = next;
    if (next.text === before.text) return;
    history.record(before, typing);
    emit('update', next.text);
}

function step(way: 'undo' | 'redo') {
    const next = history[way](state.value);
    if (next) {
        show(next);
        emit('update', next.text);
    }
    focus();
}

function toggle(mark: TextMark) {
    if (!canToggle.value[mark]) return;
    focus();
    const collapsed = state.value.start === state.value.end;
    if (collapsed && rich.value) {
        editor.value?.toggleTyping(mark);
        return;
    }
    const next = collapsed ? toggleMarkers(state.value, mark) : toggleMark(state.value, mark);
    if (!next) return;
    commit(next, false);
    show(next);
}

const choosing = ref(false);

/** Closes the variable dialog and goes back to the text, once the dialog has let go of the focus. */
async function closeVariables() {
    choosing.value = false;
    await nextTick();
    focus();
}

async function insert(path: string) {
    await closeVariables();
    const next = insertVariable(state.value, path, rich.value ? marks.value : undefined);
    commit(next, false);
    show(next);
    focus();
}

function onRichChange(next: TextSelectionState, nextMarks: Marks) {
    commit(next, true);
    marks.value = nextMarks;
}

function onRichSelect(next: TextSelectionState, nextMarks: Marks) {
    if (!rich.value || next.text !== state.value.text) return; // Never lets an older text replace a newer one
    state.value = next;
    marks.value = nextMarks;
}

function readArea(element: HTMLTextAreaElement): TextSelectionState {
    return { text: element.value, start: element.selectionStart, end: element.selectionEnd };
}

function onInput(event: Event) {
    const next = readArea(event.target as HTMLTextAreaElement);
    commit(next, true);
    marks.value = selectionMarks(next);
    if (rich.value) editor.value?.load(next);
}

useEventListener(document, 'selectionchange', () => {
    if (rich.value || !area.value || document.activeElement !== area.value) return;
    const { selectionStart: start, selectionEnd: end } = area.value;
    if (area.value.value !== state.value.text) return; // An input event is on its way
    if (start === state.value.start && end === state.value.end) return;
    state.value = { ...state.value, start, end };
    marks.value = selectionMarks(state.value);
});

/** The field's own undo stands in for the browser's (its menu entries), which doesn't know the toolbar's changes. */
function onBeforeInput(event: Event) {
    const type = (event as InputEvent).inputType;
    if (type !== 'historyUndo' && type !== 'historyRedo') return;
    event.preventDefault();
    step(type === 'historyUndo' ? 'undo' : 'redo');
}

function onKeydown(event: KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'z') step(event.shiftKey ? 'redo' : 'undo');
    else if (key === 'y' && !event.shiftKey) step('redo');
    else if (key === 'b' && !event.shiftKey) toggle('bold');
    else if (key === 'i' && !event.shiftKey) toggle('italic');
    else return;
    // Also keeps the Designer's undo from acting on the same key press.
    event.preventDefault();
}

// Changed from outside (the Designer's undo): shown, not emitted, and the old steps no longer apply.
watch(
    () => props.value,
    (value) => {
        if (value === state.value.text) return;
        history.reset();
        show(atEnd(value));
    }
);
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;
@use '@/assets/scss/focus-ring' as *;

// One frame around the header and the text. The text shows its focus on the frame; the header's controls have their own.
.markdown-field {
    @include designer-input;
    resize: none;

    &:has(.markdown-field__text :focus) {
        @include focus-ring;
    }
}

.markdown-field__header {
    border-bottom: 1px solid var(--input-edge);
}

.markdown-field__text :deep(:focus-visible) {
    outline: none;
}

.text-input {
    font: inherit;
    color: inherit;
    background: none;
    border: none;
    resize: vertical;
}

// Markdown reads as code; not while the text area only stands in for the editor that is loading.
.text-input--code {
    font-family: monospace;
}
</style>
