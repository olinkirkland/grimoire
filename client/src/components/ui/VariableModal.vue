<template>
    <Modal :open="open" :title="t('Designer.Markdown.bind')" data-variable-modal @close="emit('close')">
        <form data-variable-form @submit.prevent="insert">
            <ComboInput
                :label="t('Designer.Markdown.variable')"
                name="variable"
                placeholder="heritage.name"
                :options="sorted"
                :value="text"
                @update="text = $event"
            >
                <template #end>
                    <span class="shrink-0 flex pr-1" role="status">
                        <Badge v-if="path" :variant="known ? 'success' : 'caution'" data-variable-badge>
                            {{ t(known ? 'Designer.Markdown.valid' : 'Designer.Markdown.invalid') }}
                        </Badge>
                    </span>
                </template>
            </ComboInput>
        </form>
        <EmptyMessage v-if="!variables.length" data-variables-empty>
            {{ t('Designer.Markdown.no-variables') }}
        </EmptyMessage>
        <template #actions>
            <Button data-action="cancel" @click="emit('close')">{{ t('Designer.cancel') }}</Button>
            <Button primary :disabled="!path" data-action="insert-variable" @click="insert">
                {{ t('Designer.Markdown.insert') }}
            </Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import Badge from './Badge.vue';
import Button from './Button.vue';
import ComboInput from './ComboInput.vue';
import EmptyMessage from './EmptyMessage.vue';
import Modal from './Modal.vue';

// The dialog of a text toolbar's Variable button: choose a variable from the list or type one. A badge says whether it
// is one of `variables`; Insert (or Enter) emits `insert` either way, so a variable can be written before its block
// exists. Cancel, Escape and the X only ask to close.
const props = defineProps<{ open: boolean; variables: readonly string[] }>();
const emit = defineEmits<{ close: []; insert: [path: string] }>();
const { t } = useI18n();

const text = ref('');
watch(
    () => props.open,
    (open) => {
        if (open) text.value = '';
    }
);

const path = computed(() => text.value.trim());
const known = computed(() => props.variables.includes(path.value));
const sorted = computed(() => [...props.variables].sort((a, b) => a.localeCompare(b)));

function insert() {
    if (path.value) emit('insert', path.value);
}
</script>
