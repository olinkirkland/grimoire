<template>
    <Modal :open="open" :title="t('Designer.New.step-title')" data-new-step-modal @close="emit('close')">
        <form ref="form" class="flex flex-col gap-5" @submit.prevent="create">
            <TextInput :label="t('Designer.New.name')" name="new-name" :value="name" @update="name = $event ?? ''" />
        </form>
        <template #actions>
            <Button data-action="cancel-new" @click="emit('close')">{{ t('Designer.cancel') }}</Button>
            <Button primary :disabled="!name.trim()" data-action="create-new" @click="create">
                {{ t('Designer.New.create') }}
            </Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

// The New step dialog: type the step's name. Create emits the trimmed name; the parent adds the step.
// (New Data adds an "Untitled …" item at once, with no dialog.)
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; create: [name: string] }>();
const { t } = useI18n();

const name = ref('');
const form = ref<HTMLElement | null>(null);

watch(
    () => props.open,
    (open) => {
        if (!open) return;
        name.value = '';
        void nextTick(() => setTimeout(() => form.value?.querySelector('input')?.focus(), 0));
    }
);

function create() {
    const trimmed = name.value.trim();
    if (trimmed) emit('create', trimmed);
}
</script>
