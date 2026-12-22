<template>
    <section class="flex flex-col gap-5" data-list-properties>
        <form class="flex flex-col gap-3" @submit.prevent>
            <ComboBox
                :label="t('Designer.ListData.tags')"
                name="tags"
                optional
                :options="suggestions"
                allow-custom
                :hint="t('Designer.ListData.tags-hint')"
                :placeholder="t('Designer.Tags.placeholder')"
                :remove-label="t('Designer.Tags.remove')"
                :chip-action="t('Designer.Tags.chip-action')"
                :value="tags"
                @update="designer.setListTags(listId, $event)"
                @select="designer.setDataQuery($event)"
            />
        </form>
        <div class="flex flex-col gap-2.5">
            <h4 class="list-properties__title">{{ t('Designer.ListData.items') }}</h4>
            <ListItemTable
                :items="items"
                :selected="selectedItem"
                @select="designer.selectListItem(listId, $event)"
                @reorder="(from, to) => designer.moveListItem(listId, from, to)"
            />
            <div>
                <Button type="button" full-width data-action="list-item-add" @click="designer.addListItem(listId)">
                    <i class="fas fa-plus"></i>
                    <span>{{ t('Designer.ListData.add-item') }}</span>
                </Button>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import ComboBox from '@/components/ui/ComboBox.vue';
import { useDesignerStore } from '@/store/designer-store';
import { allTags, rawLists, rawTags } from '@/utils/designer-data';
import { listItemFields, rawListItems } from '@/utils/list-items';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ListItemTable from './ListItemTable.vue';

// A list's form on the Data canvas (its name and id are in the drawer, `DataProperties`): its tags, then its items
// as a table (`ListItemTable`: a click selects an item and the drawer edits it, a grip reorders it) and Add item.
const props = defineProps<{ listId: string }>();
const { t } = useI18n();
const designer = useDesignerStore();

const tags = computed(() => rawTags(designer.draft ? rawLists(designer.draft)[props.listId] : undefined));
const suggestions = computed(() => (designer.draft ? allTags(designer.draft) : []));
const items = computed(() => (designer.draft ? rawListItems(designer.draft, props.listId).map(listItemFields) : []));
const selectedItem = computed(() => {
    const selection = designer.selection;
    return selection?.kind === 'list' && selection.id === props.listId ? selection.item : undefined;
});
</script>

<style scoped lang="scss">
.list-properties__title {
    font-size: 1.2rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}
</style>
