<template>
    <div class="field flex flex-col gap-1.5">
        <component :is="labelFor ? 'label' : 'span'" class="field__label flex items-center gap-2" :for="labelFor">
            <span>{{ label }}</span>
            <span v-if="optional" class="field__optional">{{ t('Designer.Field.optional') }}</span>
        </component>
        <slot></slot>
        <p v-if="hint" class="field__hint">{{ hint }}</p>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

// A labelled form field of the designer: an uppercase label (marked "optional" when it may be left empty), the
// input in the slot and a short hint under it. `labelFor` ties the label to the input's id.
defineProps<{ label: string; labelFor?: string; optional?: boolean; hint?: string }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.field__label {
    font-size: 1.2rem;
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
}

.field__hint {
    font-size: 1.2rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
