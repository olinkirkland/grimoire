<template>
    <div class="markdown-controls flex gap-5 w-full p-2 pb-1.5" data-markdown-toolbar @mousedown="keepFocus">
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
            <MiniButton
                :label="t('Designer.Markdown.bind')"
                :aria-expanded="choosing"
                data-markdown="variable"
                @click="emit('variable')"
            >
                <i class="fas fa-link"></i>
            </MiniButton>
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

// The toolbar above a MarkdownField. `rich` is the mode the field is in; `marks` are those of the selection;
// `choosing` is whether the variable picker is open.
defineProps<{ rich: boolean; marks: Marks; canToggle: Marks; choosing: boolean }>();
const emit = defineEmits<{
    toggle: [mark: TextMark];
    variable: [];
    switch: [];
}>();
const { t } = useI18n();
const MARKS = ['bold', 'italic'] as const;

/** A press on the toolbar leaves focus and the selection in the text. */
function keepFocus(event: MouseEvent) {
    event.preventDefault();
}
</script>

<style scoped lang="scss">
.markdown-controls {
    border-bottom: 1px solid var(--input-edge);
}

[aria-pressed='true'],
[aria-expanded='true'] {
    color: var(--primary-dark);
    background-color: var(--overlay);
}

// A press on a disabled button goes to the toolbar, which keeps the focus in the text.
:disabled {
    pointer-events: none;
}
</style>
