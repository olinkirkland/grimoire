<template>
    <FieldShell
        class="number-field"
        :label="label"
        :label-for="id"
        :optional="optional"
        :optional-id="optionalId"
        :hint="hint"
        inline
    >
        <input
            :id="id"
            class="number-input w-full px-2.5 py-2"
            type="number"
            step="1"
            :min="min"
            :max="max"
            :value="numberValue(value) ?? ''"
            :data-field="name"
            :aria-describedby="optional ? optionalId : undefined"
            v-bind="NO_AUTOFILL"
            @input="onInput"
            @change="onChange"
        />
    </FieldShell>
</template>

<script setup lang="ts">
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { numberValue } from '@/utils/block-fields';
import { nextTick, useId } from 'vue';
import FieldShell from './FieldShell.vue';

// A whole-number field of a block form, with the schema's bounds. Emptied, it emits `undefined` and the key is
// removed (a required one then shows as a problem). With `commit`, it emits only when the entry is finished (Enter
// or leaving the field), so the parent can hold the number to a range while it is not being typed; the field then
// shows the stored value again, even when that is what it showed before.
const props = defineProps<{
    label: string;
    value: unknown;
    name?: string;
    min?: number;
    max?: number;
    optional?: boolean;
    hint?: string;
    commit?: boolean;
}>();
const emit = defineEmits<{ update: [value: number | undefined] }>();
const id = useId();
const optionalId = `${id}-optional`;

function emitText(text: string) {
    const number = Number(text);
    emit('update', text === '' || !Number.isFinite(number) ? undefined : number);
}

function onInput(event: Event) {
    if (!props.commit) emitText((event.target as HTMLInputElement).value);
}

function onChange(event: Event) {
    if (!props.commit) return;
    const input = event.target as HTMLInputElement;
    emitText(input.value);
    void nextTick(() => (input.value = String(numberValue(props.value) ?? '')));
}
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.number-input {
    @include designer-input;
}

// Narrow, but with room for the label segment as well as the number.
.number-field {
    max-width: 22rem;
}
</style>
