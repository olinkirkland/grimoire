<template>
    <FieldShell :label="label" :label-for="id" :optional="optional" :hint="hint">
        <input
            :id="id"
            class="number-input px-2.5 py-2"
            type="number"
            step="1"
            :min="min"
            :max="max"
            :value="numberValue(value) ?? ''"
            :data-field="name"
            v-bind="NO_AUTOFILL"
            @input="onInput"
        />
    </FieldShell>
</template>

<script setup lang="ts">
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { numberValue } from '@/utils/block-fields';
import { useId } from 'vue';
import FieldShell from './FieldShell.vue';

// A whole-number field of a block form, with the schema's bounds. Emptied, it emits `undefined` and the key is
// removed (a required one then shows as a problem).
defineProps<{
    label: string;
    value: unknown;
    name?: string;
    min?: number;
    max?: number;
    optional?: boolean;
    hint?: string;
}>();
const emit = defineEmits<{ update: [value: number | undefined] }>();
const id = useId();

function onInput(event: Event) {
    const text = (event.target as HTMLInputElement).value;
    const number = Number(text);
    emit('update', text === '' || !Number.isFinite(number) ? undefined : number);
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.number-input {
    @include designer-input;
    max-width: 12rem;
}
</style>
