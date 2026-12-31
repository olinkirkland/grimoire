<template>
    <div
        class="markdown-controls flex gap-5 w-full absolute top-0 p-2 pb-1.5 mb-2"
        data-markdown-toolbar
        @mousedown="keepFocus"
    >
        <div class="flex gap-1">
            <MiniButton
                :label="t('Designer.Markdown.undo')"
                :disabled="!canUndo"
                :class="{ disabled: !canUndo }"
                data-markdown="undo"
                @click="emit('undo')"
            >
                <i class="fas fa-undo"></i>
            </MiniButton>
            <MiniButton
                :label="t('Designer.Markdown.redo')"
                :disabled="!canRedo"
                :class="{ disabled: !canRedo }"
                data-markdown="redo"
                @click="emit('redo')"
            >
                <i class="fas fa-redo"></i>
            </MiniButton>
        </div>
        <div class="vr"></div>
        <div class="flex gap-1">
            <MiniButton
                v-for="mark in MARKS"
                :key="mark"
                :label="t(`Designer.Markdown.${mark}`)"
                :aria-pressed="marks[mark]"
                :disabled="!canToggle[mark]"
                :class="{ disabled: !canToggle[mark] }"
                :data-markdown="mark"
                @click="emit('toggle', mark)"
            >
                <i :class="`fas fa-${mark}`"></i>
            </MiniButton>
            <VariablePopover @insert="emit('insert', $event)" @cancel="emit('cancel')" />
        </div>
        <MiniButton
            :label="t(rich ? 'Designer.Markdown.to-markdown' : 'Designer.Markdown.to-rich-text')"
            class="ml-auto"
            data-markdown="mode"
            @click="emit('switch')"
        >
            <i :class="rich ? 'fab fa-markdown' : 'fas fa-font'"></i>
        </MiniButton>
    </div>
</template>

<script setup lang="ts">
import type { Marks, TextMark } from '@/utils/markdown-tokens';
import { useI18n } from 'vue-i18n';
import MiniButton from './MiniButton.vue';
import VariablePopover from './VariablePopover.vue';

// The toolbar above a MarkdownField. `rich` is the mode the field is in; `marks` are those of the selection.
defineProps<{ rich: boolean; marks: Marks; canToggle: Marks; canUndo: boolean; canRedo: boolean }>();
const emit = defineEmits<{
    undo: [];
    redo: [];
    toggle: [mark: TextMark];
    insert: [path: string];
    /** The Variable popover was closed with Escape. */
    cancel: [];
    switch: [];
}>();
const { t } = useI18n();
const MARKS = ['bold', 'italic'] as const;

/** A press on the toolbar leaves focus and the selection in the text; the popover's own field may take them. */
function keepFocus(event: MouseEvent) {
    if (event.target instanceof Element && !event.target.closest('[data-variable-form]')) event.preventDefault();
}
</script>

<style scoped lang="scss">
.markdown-controls {
    border-bottom: 1px solid var(--input-edge);
}

[aria-pressed='true'] {
    color: var(--primary-dark);
    background-color: var(--overlay);
}

// A press on a disabled button goes to the toolbar, which keeps the focus in the text.
:disabled {
    pointer-events: none;
}
</style>
