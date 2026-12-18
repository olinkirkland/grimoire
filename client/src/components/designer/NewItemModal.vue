<template>
    <Modal :open="open" :title="title" data-new-item-modal @close="emit('close')">
        <form ref="form" class="flex flex-col gap-5" @submit.prevent="create">
            <ButtonBar v-if="kinds.length > 1" full-width data-new-item-kinds>
                <Button
                    v-for="option in kinds"
                    :key="option"
                    type="button"
                    :pressed="kind === option"
                    :aria-pressed="kind === option"
                    :data-kind="option"
                    @click.prevent="kind = option"
                >
                    {{ t(`Designer.Data.kind.${option}`) }}
                </Button>
            </ButtonBar>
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
import ButtonBar from '@/components/ui/ButtonBar.vue';
import Modal from '@/components/ui/Modal.vue';
import TextInput from '@/components/ui/TextInput.vue';
import type { DataKind } from '@/utils/designer-data';
import { nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

// "New" dialog: type a name and (with more than one `kinds`) pick what to make. Used for New Data (path, talent,
// table) and for a new step (no kind choice). Create emits the kind and the trimmed name; the parent adds it.
const props = defineProps<{ open: boolean; title: string; kinds: DataKind[]; initialKind?: DataKind }>();
const emit = defineEmits<{ close: []; create: [kind: DataKind, name: string] }>();
const { t } = useI18n();

const kind = ref<DataKind>(props.kinds[0]);
const name = ref('');
const form = ref<HTMLElement | null>(null);

watch(
    () => props.open,
    (open) => {
        if (!open) return;
        name.value = '';
        kind.value = props.initialKind && props.kinds.includes(props.initialKind) ? props.initialKind : props.kinds[0];
        void nextTick(() => setTimeout(() => form.value?.querySelector('input')?.focus(), 0));
    }
);

function create() {
    const trimmed = name.value.trim();
    if (trimmed) emit('create', kind.value, trimmed);
}
</script>
