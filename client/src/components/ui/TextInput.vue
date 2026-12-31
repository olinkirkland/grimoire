<template>
    <FieldShell :label="label" :label-for="id" :hint="hint" :error="error" :hide-label="hideLabel" :inline="!multiline">
        <MarkdownField
            v-if="multiline && markdown"
            :id="id"
            :label="label"
            :value="textValue(value)"
            :name="name"
            :placeholder="placeholder"
            :invalid="Boolean(error)"
            @update="update"
            @blur="emit('blur')"
        />

        <textarea
            v-else-if="multiline"
            :id="id"
            class="text-input w-full px-2.5 py-2"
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
import { useId } from 'vue';
import FieldShell from './FieldShell.vue';
import MarkdownField from './MarkdownField.vue';

// A text field of a block form (a one-line one has its label inside it, a multi-line one above it). An optional field emptied
// emits `undefined`, so its key is removed instead of storing an empty string. Blur tells the parent typing is done.
// A stored value of the wrong type shows as its JSON, ready to be typed over. `markdown` makes a multi-line field
// a rich text editor of the markup world text may use, with a toolbar (MarkdownField).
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
const id = useId();

function onInput(event: Event) {
    update((event.target as HTMLInputElement | HTMLTextAreaElement).value);
}

function update(value: string) {
    emit('update', props.optional && !value ? undefined : value);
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
</style>
