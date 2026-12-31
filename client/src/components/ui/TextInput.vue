<template>
    <FieldShell :label="label" :label-for="id" :hint="hint" :error="error" :hide-label="hideLabel" :inline="!multiline">
        <div class="relative" v-if="multiline">
            <textarea
                :id="id"
                class="text-input w-full px-2.5 py-2 pt-18"
                rows="4"
                :value="textValue(value)"
                :placeholder="placeholder"
                :data-field="name"
                :aria-invalid="error ? 'true' : undefined"
                v-bind="NO_AUTOFILL"
                @input="onInput"
                @blur="emit('blur')"
            >
            </textarea>

            <div v-if="markdown" class="flex gap-5 w-full absolute top-0 p-2 pb-1.5 mb-2 markdown-controls">
                <div class="flex gap-1">
                    <MiniButton :label="t('Designer.Markdown.undo')"><i class="fas fa-undo"></i></MiniButton>
                    <MiniButton :label="t('Designer.Markdown.redo')"><i class="fas fa-redo"></i></MiniButton>
                </div>
                <div class="vr"></div>
                <div class="flex gap-1">
                    <MiniButton :label="t('Designer.Markdown.bold')"><i class="fas fa-bold"></i></MiniButton>
                    <MiniButton :label="t('Designer.Markdown.italic')"><i class="fas fa-italic"></i></MiniButton>
                    <MiniButton :label="t('Designer.Markdown.bind')"><i class="fas fa-link"></i></MiniButton>
                </div>
                <MiniButton
                    @click="useRichTextEditor = !useRichTextEditor"
                    :label="t(useRichTextEditor ? 'Designer.Markdown.to-rich-text' : 'Designer.Markdown.to-markdown')"
                    class="ml-auto"
                >
                    <i :class="useRichTextEditor ? 'fas fa-font' : 'fab fa-markdown'"></i>
                </MiniButton>
            </div>
        </div>

        <input
            v-else
            :id="id"
            class="text-input w-full px-2.5"
            :value="textValue(value)"
            :placeholder="placeholder"
            :data-field="name"
            :aria-invalid="error ? 'true' : undefined"
            v-bind="NO_AUTOFILL"
            @input="onInput"
            @blur="emit('blur')"
        />
    </FieldShell>
</template>

<script setup lang="ts">
import { textValue } from '@/utils/block-fields';
import { NO_AUTOFILL } from '@/utils/ui/no-autofill';
import { ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import FieldShell from './FieldShell.vue';
import MiniButton from './MiniButton.vue';

// A text field of a block form (a one-line one has its label inside it, a multi-line one above it). An optional field emptied
// emits `undefined`, so its key is removed instead of storing an empty string. Blur tells the parent typing is done.
// A stored value of the wrong type shows as its JSON, ready to be typed over. `markdown` adds a toolbar above a multi-line field (its buttons do nothing yet).
const props = defineProps<{
    label: string;
    value: unknown;
    name?: string;
    optional?: boolean;
    /** Hides the visible label; it stays for assistive tech. */
    hideLabel?: boolean;
    multiline?: boolean;
    markdown?: boolean;
    hint?: string;
    placeholder?: string;
    /** Shown under the field (and marks it invalid) while what is typed can't be used. */
    error?: string;
}>();
const emit = defineEmits<{ update: [value: string | undefined]; blur: [] }>();
const { t } = useI18n();
const id = useId();
const useRichTextEditor = ref(true);

function onInput(event: Event) {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    emit('update', props.optional && !target.value ? undefined : target.value);
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.text-input {
    @include designer-input;
}

input.text-input {
    height: var(--control-height);
}

.markdown-controls {
    border-bottom: 1px solid var(--input-edge);
}
</style>
