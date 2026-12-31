<template>
    <FieldShell
        :label="label"
        :label-for="id"
        :hint="hint"
        :error="error"
        :hide-label="hideLabel"
        :inline="!multiline"
        :answer="answer"
    >
        <MarkdownField
            v-if="multiline && markdown"
            :id="id"
            :label="label"
            :value="textValue(value)"
            :name="name"
            :placeholder="placeholder"
            :invalid="Boolean(error)"
            :variables="variables"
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

        <div v-else class="flex items-stretch">
            <input
                :id="id"
                ref="input"
                class="text-input w-full px-2.5"
                :class="{ 'text-input--answer': answer }"
                :value="textValue(value)"
                :placeholder="placeholder"
                :data-field="name"
                :aria-invalid="error ? 'true' : undefined"
                v-bind="NO_AUTOFILL"
                @input="onInput"
                @keydown.enter="onEnter"
                @focus="focused = true"
                @blur="onBlur"
            />
            <button
                v-if="answer && focused && textValue(value)"
                type="button"
                class="text-input__clear shrink-0"
                tabindex="-1"
                aria-hidden="true"
                data-action="clear"
                @mousedown="onClear"
            >
                <i class="fas fa-times-circle"></i>
            </button>
        </div>
        <template v-if="$slots.append" #append>
            <slot name="append"></slot>
        </template>
    </FieldShell>
</template>

<script setup lang="ts">
import { textValue } from '@/utils/block-fields';
import { NO_AUTOFILL } from '@/utils/ui/no-autofill';
import { ref, useId } from 'vue';
import FieldShell from './FieldShell.vue';
import MarkdownField from './MarkdownField.vue';

// A text field of a block form (a one-line one has its label inside it, a multi-line one above it). An optional field emptied
// emits `undefined`, so its key is removed instead of storing an empty string. Blur tells the parent typing is done.
// A stored value of the wrong type shows as its JSON, ready to be typed over. `markdown` makes a multi-line field
// a rich text editor of the markup world text may use, with a toolbar (MarkdownField). `answer` makes a one-line field
// one that players fill in: larger text, a clear button while it is focused, and Enter finishes typing. The `append`
// slot puts buttons at the end of a one-line field.
const props = defineProps<{
    label: string;
    value: unknown;
    name?: string;
    optional?: boolean;
    /** Hides the visible label; it stays for assistive tech. */
    hideLabel?: boolean;
    multiline?: boolean;
    markdown?: boolean;
    /** The variables a `markdown` field offers to insert; without them it has no Variable button. */
    variables?: readonly string[];
    hint?: string;
    placeholder?: string;
    /** Shown under the field (and marks it invalid) while what is typed can't be used. */
    error?: string;
    answer?: boolean;
}>();
const emit = defineEmits<{ update: [value: string | undefined]; blur: [] }>();
const id = useId();
const input = ref<HTMLInputElement | null>(null);
const focused = ref(false);

function onInput(event: Event) {
    update((event.target as HTMLInputElement | HTMLTextAreaElement).value);
}

function update(value: string) {
    emit('update', props.optional && !value ? undefined : value);
}

function onEnter() {
    if (props.answer) input.value?.blur();
}

function onBlur() {
    emit('blur');
    // iOS blurs the input before the clear button gets its press, so the button stays for one more frame.
    requestAnimationFrame(() => {
        focused.value = document.activeElement === input.value && input.value !== null;
    });
}

function onClear() {
    update('');
    // The press takes the focus (always on iOS), so give it back.
    requestAnimationFrame(() => input.value?.focus());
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

.text-input--answer {
    @include answer-input;
}

.text-input__clear {
    width: 3.2rem;
    color: var(--primary);
    cursor: pointer;
}
</style>
