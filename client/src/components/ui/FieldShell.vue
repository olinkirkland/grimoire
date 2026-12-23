<template>
    <div class="field flex flex-col gap-1.5">
        <div v-if="boxed" class="field__box flex items-stretch" data-field-box>
            <component
                :is="labelFor ? 'label' : 'span'"
                :id="labelId"
                v-tooltip="cutOff ? label : ''"
                class="field__tag flex items-center px-3"
                :class="{ 'field__tag--text': labelFor && !dropdown }"
                :for="labelFor"
                @click="emit('label-click')"
                @pointerenter="measure"
            >
                <span ref="tagText" class="secondary">{{ label }}</span>
            </component>
            <div class="field__control grow min-w-0">
                <slot></slot>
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
        <p v-if="error" class="field__error" role="alert" data-field-error>{{ error }}</p>
        <small v-if="optional" :id="optionalId" class="field__optional muted">{{ t('Designer.Field.optional') }}</small>
        <p v-if="hint" class="field__hint flex items-start gap-2 p-3">
            <i class="field__hint-icon fas fa-info-circle" aria-hidden="true"></i>
            <span>{{ hint }}</span>
        </p>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { vTooltip } from '@/directives/tooltip';

// A labeled form field of the designer. With `inline` (one-line inputs) the label sits in a tinted segment at the
// left inside the field, like InputGroup, and the border and focus ring belong to the whole field; otherwise the
// label is plain text above. Under the input: an error, a small "optional" (give it an `optionalId` and point the
// control's `aria-describedby` at it) and a hint panel. `labelFor` ties the label to the input's id; `labelId`
// gives the label an id, for a control named by `aria-labelledby`. `hideLabel` shows no label, only for assistive
// tech. `dropdown` marks a control that isn't typed into, so its label doesn't show the text cursor. The `below` slot is a row under the field, before the error.
const props = defineProps<{
    label: string;
    labelFor?: string;
    labelId?: string;
    optional?: boolean;
    hint?: string;
    error?: string;
    hideLabel?: boolean;
    inline?: boolean;
    dropdown?: boolean;
    optionalId?: string;
}>();
const emit = defineEmits<{ 'label-click': [] }>();
const boxed = computed(() => props.inline && !props.hideLabel);
const { t } = useI18n();

// The tag's tooltip shows the full label, but only when the segment cuts it off.
const tagText = ref<HTMLElement | null>(null);
const cutOff = ref(false);
function measure() {
    const text = tagText.value;
    cutOff.value = !!text && text.scrollWidth > text.clientWidth;
}
onMounted(measure);
watch(
    () => props.label,
    () => void nextTick(measure)
);
</script>

<style scoped lang="scss">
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
    &:hover:not(:has(:disabled)) {
        border-color: var(--input-edge-hover);
    }

    &:focus-within {
        outline: 2px solid var(--primary-dark);
        outline-offset: 2px;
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

// The control inside loses its own frame (important: the inputs' own hover and focus rules are as specific).
.field__control :deep(:is(input, select, button)) {
    background-color: transparent !important;
    border: 0 !important;
    border-radius: 0 !important;
    outline: none !important;
}

.field__error {
    font-size: 1.2rem;
    color: var(--error);
}

.field__hint {
    font-size: 1.2rem;
    font-style: italic;
    line-height: 1.5;
    color: var(--ink);
    background-color: var(--overlay);
    border-radius: var(--radius);

    // Text and icon sit at 80%; the panel's own tint stays as is.
    > * {
        opacity: 0.6;
    }
}

.field__hint-icon {
    flex-shrink: 0;
    // The icon's box is one line of the text tall, so it sits level with the first line.
    line-height: 1.4;
    font-style: normal;
}
</style>
