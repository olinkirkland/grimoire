<template>
    <Modal
        :open="open"
        :title="t(multiple ? 'Designer.PickLists.title' : 'Designer.PickLists.title-one')"
        data-pick-lists
        @close="emit('close')"
    >
        <TextInput
            :label="t('Designer.Data.search')"
            name="pick-lists-search"
            :placeholder="t('Designer.Data.search-placeholder-list')"
            :value="query"
            @update="query = $event ?? ''"
        />
        <div class="pick-lists__tree">
            <EmptyMessage v-if="!lists.length" data-pick-lists-empty>{{ t('Designer.PickLists.empty') }}</EmptyMessage>
            <EmptyMessage v-else-if="!shown.length" data-pick-lists-no-match>
                {{ t('Designer.Data.no-match') }}
            </EmptyMessage>
            <DataTree
                :items="shown"
                :ticked="multiple ? ticked : undefined"
                :is-current="(item) => picked.includes(item.id)"
                @select="select($event.id)"
            />
        </div>
        <template #actions>
            <Button data-action="cancel" @click="emit('close')">{{ t('Designer.PickLists.cancel') }}</Button>
            <Button v-if="multiple" primary data-action="done" @click="pick(ticked)">
                {{ t('Designer.PickLists.done') }}
            </Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
// The Designer's list picker: the draft's lists as Data > Lists shows them (search, category headers, sorted by
// name). With `multiple` lists are ticked and Done emits them all: the ones picked before keep their order, new ones
// follow, and picked ids the draft doesn't have stay. Otherwise a click on a list emits it at once. Either way it then
// asks to close; Cancel, Escape and the X change nothing.
import DataTree from '@/components/designer/DataTree.vue';
import Button from '@/components/ui/Button.vue';
import EmptyMessage from '@/components/ui/EmptyMessage.vue';
import Modal from '@/components/ui/Modal.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { dataItems, filterDataItems, sortedDataItems } from '@/utils/designer/designer-data';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ open: boolean; picked: readonly string[]; multiple?: boolean }>();
const emit = defineEmits<{ close: []; pick: [ids: string[]] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const query = ref('');
const ticked = ref<string[]>([]);
watch(
    () => props.open,
    (open) => {
        if (!open) return;
        query.value = '';
        ticked.value = [...props.picked];
    },
    { immediate: true }
);

const lists = computed(() => (props.open && designer.draft ? sortedDataItems(dataItems(designer.draft), 'list') : []));
const shown = computed(() => filterDataItems(lists.value, 'list', query.value));

function select(id: string) {
    if (!props.multiple) pick([id]);
    else if (ticked.value.includes(id)) ticked.value = ticked.value.filter((other) => other !== id);
    else ticked.value = [...ticked.value, id];
}

function pick(ids: readonly string[]) {
    emit('pick', [...ids]);
    emit('close');
}
</script>

<style scoped lang="scss">
.pick-lists__tree {
    max-height: 60vh;
    overflow-y: auto;
}
</style>
