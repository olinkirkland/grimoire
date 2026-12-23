<template>
    <FieldShell
        :label="label"
        :label-for="id"
        :optional="optional"
        :optional-id="optionalId"
        :hint="hint"
        inline
        dropdown
    >
        <RefSelect
            :id="id"
            :described-by="optional ? optionalId : undefined"
            :other-to="`#${otherId}`"
            :value="value"
            :options="options"
            :name="name"
            :optional="optional"
            :no-none="noNone"
            :placeholder="placeholder"
            @update="emit('update', $event)"
        />
        <template #below>
            <div :id="otherId" class="empty:hidden"></div>
        </template>
    </FieldShell>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import FieldShell from './FieldShell.vue';
import RefSelect from './RefSelect.vue';

// A labeled reference field of a block form (see RefSelect).
defineProps<{
    label: string;
    value: unknown;
    options: readonly string[];
    name?: string;
    optional?: boolean;
    hint?: string;
    noNone?: boolean;
    placeholder?: string;
}>();
const emit = defineEmits<{ update: [value: string | undefined] }>();
const id = useId();
const optionalId = `${id}-optional`;
const otherId = `${id}-other`;
</script>
