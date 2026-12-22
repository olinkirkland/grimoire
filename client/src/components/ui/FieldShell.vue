<template>
    <div class="field flex flex-col gap-1.5">
        <component
            :is="labelFor ? 'label' : 'span'"
            :id="labelId"
            class="field__label flex items-center gap-2"
            :for="labelFor"
        >
            <small :class="{ 'sr-only': hideLabel }">{{ label }}</small>
            <small v-if="optional" class="field__optional">{{ t('Designer.Field.optional') }}</small>
        </component>
        <slot></slot>
        <p v-if="error" class="field__error" role="alert" data-field-error>{{ error }}</p>
        <p v-if="hint" class="field__hint p-2">{{ hint }}</p>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

// A labeled form field of the designer: a small uppercase label (with a muted "optional" when it may be left
// empty), the input in the slot, an error under it while one is given and, when one is given, a hint in a panel.
// `labelFor` ties the label to the input's id; `labelId` gives the label an id, for a control named by
// `aria-labelledby`.
defineProps<{
    label: string;
    labelFor?: string;
    labelId?: string;
    optional?: boolean;
    hint?: string;
    error?: string;
    hideLabel?: boolean;
}>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.field__label {
    font-size: 1rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.field__optional {
    font-weight: normal;
    font-style: italic;
    text-transform: none;
    letter-spacing: 0;
    opacity: 0.6;
}

.field__error {
    font-size: 1.2rem;
    color: var(--error);
}

.field__hint {
    font-size: 1rem;
    font-style: italic;
    line-height: 1.4;
    color: var(--surface-dark);
    background-color: rgba(0, 0, 0, 0.05);
    border-radius: var(--radius);
}
</style>
