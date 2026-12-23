<template>
    <section class="flex flex-col gap-8" data-list-item-properties>
        <div class="flex items-center justify-between gap-3">
            <h3 class="list-item-properties__title">{{ t('Designer.ListItem.title') }}</h3>
            <CloseButton @click="designer.selectListItem(listId)" />
        </div>
        <p v-if="!fields" class="list-item-properties__note" data-item-missing>{{ t('Designer.ListItem.missing') }}</p>
        <template v-else>
            <form class="flex flex-col gap-8" @submit.prevent>
                <TextInput
                    :label="t('Designer.Data.id-label')"
                    name="id"
                    :value="idText"
                    :hint="t('Designer.ListItem.id-hint')"
                    :error="idError"
                    data-item-id
                    @update="idText = $event ?? ''"
                    @blur="commitId"
                />
                <TextInput
                    :label="t('Designer.ListItem.column.name')"
                    name="name"
                    :value="fields.label"
                    @update="designer.setListItem(listId, index, 'label', $event ?? '')"
                />
                <TextInput
                    :label="t('Designer.ListItem.column.description')"
                    name="description"
                    :value="fields.description"
                    multiline
                    optional
                    @update="designer.setListItem(listId, index, 'description', $event || undefined)"
                />
                <PayloadEditor
                    :key="index"
                    :value="fields.payload"
                    @update="designer.setListItem(listId, index, 'payload', $event)"
                />
            </form>
            <Button
                danger
                full-width
                :disabled="count < 2"
                data-action="remove-list-item"
                @click="designer.removeListItem(listId, index)"
            >
                {{ t('Designer.ListItem.remove') }}
            </Button>
            <p v-if="count < 2" class="list-item-properties__note" data-last-item>{{ t('Designer.ListItem.last') }}</p>
        </template>
    </section>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import PayloadEditor from '@/components/ui/PayloadEditor.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { listItemFields, listItemIdProblem, rawListItems } from '@/utils/list-items';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import CloseButton from './DrawerCloseButton.vue';

// The drawer's Properties for the selected item of a list (its row is highlighted in the canvas table): its id
// (checked as it is typed; a valid new id is given to it on blur, any other text goes back to the old id), name,
// description, payload as JSON, and Remove (off for a list's last item). Closing goes back to the list's own
// Properties.
const props = defineProps<{ listId: string; index: number }>();
const { t } = useI18n();
const designer = useDesignerStore();

const items = computed(() => (designer.draft ? rawListItems(designer.draft, props.listId) : []));
const count = computed(() => items.value.length);
const fields = computed(() => (props.index < count.value ? listItemFields(items.value[props.index]) : null));
const id = computed(() => fields.value?.id ?? '');

/** The id as typed; it follows the stored id whenever that changes (another item, a commit, an undo). */
const idText = ref(id.value);
watch([id, () => props.index], ([stored]) => (idText.value = stored));
const idError = computed(() => {
    if (idText.value === id.value || !designer.draft) return undefined;
    const problem = listItemIdProblem(designer.draft, props.listId, props.index, idText.value);
    return problem ? t(`Designer.ListItem.id-problem.${problem}`) : undefined;
});

/** Gives the item the typed id when it can be used; otherwise the field shows the old id again. */
function commitId() {
    if (idText.value !== id.value && !designer.setListItemId(props.listId, props.index, idText.value))
        idText.value = id.value;
}
</script>

<style scoped lang="scss">
.list-item-properties__title {
    font-size: 1.2rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.list-item-properties__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
