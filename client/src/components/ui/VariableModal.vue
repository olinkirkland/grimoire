<template>
    <Modal :open="open" :title="t('Designer.Markdown.bind')" data-variables @close="emit('close')">
        <TextInput
            :label="t('Designer.Data.search')"
            name="variables-search"
            placeholder="heritage.name"
            :value="query"
            @update="query = $event ?? ''"
        />
        <div class="variables__list">
            <EmptyMessage v-if="!variables.length" data-variables-empty>
                {{ t('Designer.Markdown.no-variables') }}
            </EmptyMessage>
            <EmptyMessage v-else-if="!shown.length" data-variables-no-match>
                {{ t('Designer.Data.no-match') }}
            </EmptyMessage>
            <ul class="flex flex-col gap-1.5">
                <li v-for="path in shown" :key="path">
                    <ListButton :data-variable="path" @click="emit('pick', path)">{{ path }}</ListButton>
                </li>
            </ul>
        </div>
        <template #actions>
            <Button data-action="cancel" @click="emit('close')">{{ t('Designer.PickLists.cancel') }}</Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from './Button.vue';
import EmptyMessage from './EmptyMessage.vue';
import ListButton from './ListButton.vue';
import Modal from './Modal.vue';
import TextInput from './TextInput.vue';

// The dialog of a text toolbar's Variable button: the variables on offer, sorted, with a search. A click emits `pick`;
// Cancel, Escape and the X only ask to close.
const props = defineProps<{ open: boolean; variables: readonly string[] }>();
const emit = defineEmits<{ close: []; pick: [path: string] }>();
const { t } = useI18n();

const query = ref('');
watch(
    () => props.open,
    (open) => {
        if (open) query.value = '';
    }
);

const shown = computed(() => {
    const text = query.value.trim().toLowerCase();
    return props.variables.filter((path) => path.toLowerCase().includes(text)).sort((a, b) => a.localeCompare(b));
});
</script>

<style scoped lang="scss">
.variables__list {
    max-height: 60vh;
    overflow-y: auto;
}
</style>
