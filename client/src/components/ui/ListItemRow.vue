<template>
    <li class="list-item-row flex flex-col gap-2 p-2" data-list-item>
        <div class="flex items-center gap-1.5">
            <span
                class="list-item-row__handle flex items-center justify-center px-2 py-2"
                :title="t('Designer.ListItem.drag')"
                data-drag-handle
            >
                <i class="fas fa-grip-vertical" aria-hidden="true"></i>
            </span>
            <input
                class="list-item-row__label grow px-2.5 py-2"
                :value="label"
                :aria-label="t('Designer.ListItem.label', { n: index + 1 })"
                data-list-item-label
                v-bind="NO_AUTOFILL"
                @input="emit('label', ($event.target as HTMLInputElement).value)"
            />
            <Button
                icon
                type="button"
                :pressed="expanded"
                :title="t(expanded ? 'Designer.ListItem.collapse' : 'Designer.ListItem.expand')"
                :aria-label="t(expanded ? 'Designer.ListItem.collapse' : 'Designer.ListItem.expand')"
                :aria-expanded="expanded"
                data-action="list-item-expand"
                @click="emit('toggle')"
            >
                <i :class="expanded ? 'fas fa-chevron-up' : 'fas fa-chevron-down'"></i>
            </Button>
            <Button
                icon
                type="button"
                :disabled="!removable"
                :title="t('Designer.List.remove')"
                :aria-label="t('Designer.List.remove')"
                data-action="list-item-remove"
                @click="emit('remove')"
            >
                <i class="fas fa-times"></i>
            </Button>
        </div>
        <div v-if="expanded" class="flex flex-col gap-3 pl-8" data-list-item-details>
            <TextInput
                :label="t('Designer.ListItem.text')"
                :value="text"
                name="text"
                multiline
                optional
                @update="emit('text', $event)"
            />
            <PayloadEditor :value="payload" :bind-options="bindOptions" @update="emit('payload', $event)" />
        </div>
    </li>
</template>

<script setup lang="ts">
import { NO_AUTOFILL } from '@/utils/no-autofill';
import { useI18n } from 'vue-i18n';
import Button from './Button.vue';
import PayloadEditor from './PayloadEditor.vue';
import TextInput from './TextInput.vue';

// One item of a list in the designer: a 2×3-dot grip (the list does the dragging), the label, and a button that
// expands the item to its optional text and payload. Remove is off for the last item (a list needs one).
defineProps<{
    index: number;
    label: string;
    text?: string;
    payload?: Record<string, unknown>;
    expanded: boolean;
    removable: boolean;
    bindOptions: readonly string[];
}>();
const emit = defineEmits<{
    label: [value: string];
    text: [value: string | undefined];
    payload: [value: Record<string, unknown> | undefined];
    toggle: [];
    remove: [];
}>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
@use '@/assets/scss/designer-fields' as *;

.list-item-row {
    list-style: none;
    background-color: var(--overlay);
    border-radius: var(--radius);
}

.list-item-row__handle {
    color: var(--surface-dark);
    cursor: grab;
    touch-action: none;
}

.list-item-row__label {
    @include designer-input;
}
</style>
