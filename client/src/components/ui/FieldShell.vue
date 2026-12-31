<template>
    <div class="field flex flex-col gap-1.5">
        <div v-if="boxed" class="field__box flex items-stretch" data-field-box>
            <component
                :is="labelFor ? 'label' : 'span'"
                :id="labelId"
                v-tooltip="cutOff ? label : ''"
                v-if="label"
                class="field__tag flex items-center px-3"
                :class="{ 'field__tag--text': labelFor && !dropdown }"
                :for="labelFor"
                @click="emit('label-click')"
                @pointerenter="measure"
            >
                <span ref="tagText" :class="{ secondary: !answer }">{{ label }}</span>
            </component>
            <div class="field__control grow min-w-0">
                <slot></slot>
            </div>
            <div v-if="$slots.append" class="field__append -my-px -mr-px" data-field-append>
                <slot name="append"></slot>
            </div>
        </div>
        <template v-else>
            <component
                :is="labelFor ? 'label' : 'span'"
                :id="labelId"
                class="field__label secondary"
                :class="{ 'sr-only': hideLabel }"
                :for="labelFor"
            >
                {{ label }}
            </component>
            <slot></slot>
        </template>
        <slot name="below"></slot>
        <small v-if="error" class="field__error" role="alert" data-field-error>{{ error }}</small>
        <aside v-if="hint" class="field__hint relative border-l-4 mt-4 p-3">
            <small class="muted">{{ hint }}</small>
        </aside>
    </div>
</template>

<script setup lang="ts">
import { useCutOff } from '@/composables/use-cut-off';
import { vTooltip } from '@/directives/tooltip';
import { computed, ref } from 'vue';

// A labeled form field of the designer. With `inline` (one-line inputs) the label sits in a tinted segment at the left
// inside the field, and the border and focus ring belong to the whole field; otherwise the label is
// plain text above. Under the input: an error and a hint panel. `labelFor` ties the label to the input's id; `labelId`
// gives the label an id, for a control named by `aria-labelledby`. `hideLabel` shows no label, only for assistive
// tech. `dropdown` marks a control that isn't typed into, so its label doesn't show the text cursor. The `below` slot
// is a row under the field, before the error; the `append` slot holds buttons at the end of an inline field. `answer`
// is a field players fill in, with body-size text. An inline field with an empty label shows no segment.
const props = defineProps<{
    label: string;
    labelFor?: string;
    labelId?: string;
    hint?: string;
    error?: string;
    hideLabel?: boolean;
    inline?: boolean;
    dropdown?: boolean;
    answer?: boolean;
}>();
const emit = defineEmits<{ 'label-click': [] }>();
const boxed = computed(() => props.inline && !props.hideLabel);

// The tag's tooltip shows the full label, but only when the segment cuts it off.
const tagText = ref<HTMLElement | null>(null);
const { cutOff, measure } = useCutOff(tagText, () => props.label);
</script>

<style scoped lang="scss">
@use '@/assets/scss/focus-ring' as *;

.field__label {
    letter-spacing: normal;
    color: var(--surface-dark);
}

// The inline field: one border, hover and focus ring around the tag and the control.
.field__box {
    background-color: var(--input-fill);
    border: 1px solid var(--input-edge);
    border-radius: var(--radius);

    // No hover border while the control is disabled.
    &:hover:not(:has(.field__control :disabled)) {
        border-color: var(--input-edge-hover);
    }

    &:focus-within {
        @include focus-ring;
    }
}

.field__tag {
    max-width: 50%;
    min-width: 0;
    flex-shrink: 0;
    letter-spacing: normal;
    color: var(--ink);
    background-color: var(--surface);
    border-right: 1px solid var(--input-edge);
    border-top-left-radius: var(--radius);
    border-bottom-left-radius: var(--radius);

    // The label of a text input shows the text cursor; a dropdown's keeps the default one.
    &.field__tag--text {
        cursor: text;
    }

    span {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
    }
}

// The box's border counts toward the height, so the control inside is that much shorter.
.field__control {
    --control-height: calc(3.2rem - 2px);
}

// The control inside loses its own frame (important: the inputs' own hover and focus rules are as specific).
.field__control :deep(:is(input, select, button)) {
    background-color: transparent !important;
    border: 0 !important;
    border-radius: 0 !important;
    outline: none !important;
}

// A button at the end takes the field's corners, whatever shape the theme gives buttons, and covers its border.
.field__append {
    --button-radius: var(--radius);

    :deep(.btn:first-of-type > .btn__content) {
        border-top-left-radius: 0;
        border-bottom-left-radius: 0;
    }
}

.field__error {
    color: var(--error);
}

// A panel with a small arrow pointing up at its field.
.field__hint {
    font-style: italic;
    line-height: 1.2;
    color: var(--ink);
    background-color: var(--overlay);
    border-left-color: rgba(0, 0, 0, 0.1);
    border-radius: var(--radius);

    &::before {
        content: '';
        position: absolute;
        bottom: 100%;
        left: 50%;
        transform: translateX(-50%);
        border-width: 6px;
        border-style: solid;
        border-color: transparent transparent rgba(0, 0, 0, 0.05) transparent;
    }
}
</style>
