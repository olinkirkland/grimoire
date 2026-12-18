<template>
    <ListEditor
        :label="label"
        :items="items"
        :create="() => ''"
        :name="name"
        :optional="optional"
        :hint="hint"
        :add-label="addLabel"
        @update="emit('update', $event.map(textValue))"
    >
        <template #default="{ item, index, set }">
            <RefSelect
                v-if="options"
                :value="item"
                :options="options"
                :aria-label="`${label} ${index + 1}`"
                @update="set($event ?? '')"
            />
            <input
                v-else
                class="string-list__input px-2.5 py-2"
                :value="textValue(item)"
                :aria-label="`${label} ${index + 1}`"
                v-bind="NO_AUTOFILL"
                @input="set(($event.target as HTMLInputElement).value)"
            />
        </template>
    </ListEditor>
</template>

<script setup lang="ts">
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { stringsValue, textValue } from '@/utils/block-fields';
import { computed } from 'vue';
import ListEditor from './ListEditor.vue';
import RefSelect from './RefSelect.vue';

// A list of strings: free text, or references chosen from `options` (with "Other…"). One stored string counts
// as a list of one. Emits the whole list; the form decides what an empty list stores.
const props = defineProps<{
    label: string;
    value: unknown;
    options?: readonly string[];
    name?: string;
    optional?: boolean;
    hint?: string;
    addLabel?: string;
}>();
const emit = defineEmits<{ update: [items: string[]] }>();

const items = computed(() => stringsValue(props.value));
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.string-list__input {
    @include designer-input;
}
</style>
