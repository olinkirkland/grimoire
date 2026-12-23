<template>
    <FieldShell
        :label="label"
        :label-for="id"
        :optional="optional"
        :optional-id="optionalId"
        :hint="hint"
        :error="error"
        :hide-label="hideLabel"
        :inline="!multiline"
    >
        <textarea
            v-if="multiline"
            :id="id"
            class="text-input w-full px-2.5 py-2"
            rows="4"
            :value="textValue(value)"
            :placeholder="placeholder"
            :data-field="name"
            :aria-invalid="error ? 'true' : undefined"
            :aria-describedby="optional ? optionalId : undefined"
            v-bind="NO_AUTOFILL"
            @input="onInput"
            @blur="emit('blur')"
        ></textarea>
        <input
            v-else
            :id="id"
            class="text-input w-full px-2.5 py-2"
            :value="textValue(value)"
            :placeholder="placeholder"
            :data-field="name"
            :aria-invalid="error ? 'true' : undefined"
            :aria-describedby="optional ? optionalId : undefined"
            v-bind="NO_AUTOFILL"
            @input="onInput"
            @blur="emit('blur')"
        />
    </FieldShell>
</template>

<script setup lang="ts">
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { textValue } from '@/utils/block-fields';
import { useId } from 'vue';
import FieldShell from './FieldShell.vue';

// A text field of a block form (a one-line one has its label inside it, a multi-line one above it). An optional field emptied
// emits `undefined`, so its key is removed instead of storing an empty string. Blur tells the parent typing is done.
// A stored value of the wrong type shows as its JSON, ready to be typed over.
const props = defineProps<{
    label: string;
    value: unknown;
    name?: string;
    optional?: boolean;
    /** Hides the visible label; it stays for assistive tech. */
    hideLabel?: boolean;
    multiline?: boolean;
    hint?: string;
    placeholder?: string;
    /** Shown under the field (and marks it invalid) while what is typed can't be used. */
    error?: string;
}>();
const emit = defineEmits<{ update: [value: string | undefined]; blur: [] }>();
const id = useId();
const optionalId = `${id}-optional`;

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
</style>
