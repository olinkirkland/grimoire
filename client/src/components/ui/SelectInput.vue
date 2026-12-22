<template>
    <FieldShell :label="label" :label-for="id" :optional="optional" :hint="hint" :hide-label="hideLabel">
        <select
            :id="id"
            class="select-input px-2 py-2"
            :value="current"
            :disabled="disabled"
            :data-field="name"
            @change="onChange"
        >
            <option v-if="optional || current === ''" value="">{{ t('Designer.Field.none') }}</option>
            <option v-if="unknown" :value="current">{{ t('Designer.Field.unknown-value', { value: current }) }}</option>
            <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
    </FieldShell>
</template>

<script setup lang="ts">
import { textValue } from '@/utils/block-fields';
import { computed, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import FieldShell from './FieldShell.vue';

export interface SelectOption {
    value: string;
    label: string;
}

// A choice from a fixed list (an enum of the schema). A stored value that isn't one of the options is still
// shown, marked, so the form doesn't hide it; an optional field can be set back to none (the key is removed).
const props = defineProps<{
    label: string;
    value: unknown;
    options: SelectOption[];
    name?: string;
    optional?: boolean;
    hint?: string;
    /** Hides the visible label; it stays for assistive tech. */
    hideLabel?: boolean;
    disabled?: boolean;
}>();
const emit = defineEmits<{ update: [value: string | undefined] }>();
const { t } = useI18n();
const id = useId();

const current = computed(() => textValue(props.value));
const unknown = computed(() => current.value !== '' && !props.options.some((option) => option.value === current.value));

function onChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    emit('update', value === '' ? undefined : value);
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.select-input {
    @include designer-select;
}
</style>
