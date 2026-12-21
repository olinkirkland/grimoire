<template>
    <div class="field flex flex-col gap-1.5">
        <component :is="labelFor ? 'label' : 'span'" class="field__label flex items-center gap-2" :for="labelFor">
            <small>{{ label }}</small>
            <small v-if="optional" class="field__optional">{{ t('Designer.Field.optional') }}</small>
        </component>
        <slot></slot>
        <div v-if="hint" class="field__hint flex items-start gap-2 p-2">
            <i class="field__hint-icon fas fa-question-circle" aria-hidden="true"></i>
            <p>{{ hint }}</p>
        </div>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

// A labelled form field of the designer: a small uppercase label (with a muted "optional" when it may be left
// empty), the input in the slot and, when one is given, a hint in a panel under it with a ? icon. `labelFor` ties
// the label to the input's id.
defineProps<{ label: string; labelFor?: string; optional?: boolean; hint?: string }>();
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

.field__hint {
    font-size: 1.2rem;
    line-height: 1.4;
    color: var(--surface-dark);
    background-color: rgba(0, 0, 0, 0.05);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
}

// The icon shares the text's line height, so the panel's padding is the same above it and to its left.
.field__hint-icon {
    line-height: inherit;
    flex-shrink: 0;
}
</style>
