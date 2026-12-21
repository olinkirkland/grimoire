<template>
    <section class="flex flex-col gap-5" data-list-properties>
        <div class="flex items-center justify-between gap-3">
            <h3 class="list-properties__title">{{ t('Designer.ListData.title') }}</h3>
            <CloseButton @click="designer.clearSelection()" />
        </div>
        <form class="flex flex-col gap-3" @submit.prevent>
            <TextInput
                :label="t('Designer.ListData.name')"
                name="name"
                :value="label"
                @update="designer.renameList(listId, $event ?? '')"
            />
            <TagPicker
                :label="t('Designer.ListData.tags')"
                name="tags"
                optional
                :suggestions="suggestions"
                :hint="t('Designer.ListData.tags-hint')"
                :placeholder="t('Designer.Tags.placeholder')"
                :remove-label="t('Designer.Tags.remove')"
                :chip-title="t('Designer.Tags.chip-title')"
                :value="tags"
                @update="designer.setListTags(listId, $event)"
                @select="designer.setDataQuery($event)"
            />
        </form>
        <p class="list-properties__note">{{ t('Designer.ListData.id', { id: listId }) }}</p>
        <div class="flex flex-col gap-2.5">
            <h4 class="list-properties__title">{{ t('Designer.ListData.items') }}</h4>
            <ol ref="itemList" class="flex flex-col gap-2" data-list-items>
                <ListItemRow
                    v-for="(item, index) in items"
                    :key="index"
                    :index="index"
                    :label="item.label"
                    :text="item.text"
                    :payload="item.payload"
                    :expanded="expanded.has(index)"
                    :removable="items.length > 1"
                    :bind-options="binds"
                    @label="designer.setListItem(listId, index, 'label', $event)"
                    @text="designer.setListItem(listId, index, 'text', $event)"
                    @payload="designer.setListItem(listId, index, 'payload', $event)"
                    @toggle="toggle(index)"
                    @remove="remove(index)"
                />
            </ol>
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
import ListItemRow from '@/components/ui/ListItemRow.vue';
import TagPicker from '@/components/ui/TagPicker.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { draftRefs } from '@/utils/block-fields';
import { itemRecord } from '@/utils/designer-catalog';
import { allTags, rawLists, rawTags } from '@/utils/designer-data';
import { listItemFields, rawListItems } from '@/utils/list-items';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CloseButton from './DrawerCloseButton.vue';
import { useSortableList } from './use-sortable';

// A list in the drawer: its name and id, then its items, one row each (label, drag grip, expand to text and
// payload, remove) and Add item. Rows reorder by dragging their grip; an expanded row stays expanded as it moves.
const props = defineProps<{ listId: string }>();
const { t } = useI18n();
const designer = useDesignerStore();

const label = computed(() => itemRecord(designer.draft ? rawLists(designer.draft)[props.listId] : undefined).label);
const tags = computed(() => rawTags(designer.draft ? rawLists(designer.draft)[props.listId] : undefined));
const suggestions = computed(() => (designer.draft ? allTags(designer.draft) : []));
const items = computed(() => (designer.draft ? rawListItems(designer.draft, props.listId).map(listItemFields) : []));
const binds = computed(() => draftRefs(designer.draft).binds);

/** The places of the expanded rows. */
const expanded = ref(new Set<number>());

function toggle(index: number) {
    const next = new Set(expanded.value);
    if (!next.delete(index)) next.add(index);
    expanded.value = next;
}

/** Where the row at `index` ends up after the row at `from` moves to `to`. */
function placeAfterMove(index: number, from: number, to: number): number {
    if (index === from) return to;
    if (from < index && index <= to) return index - 1;
    if (to <= index && index < from) return index + 1;
    return index;
}

function remove(index: number) {
    designer.removeListItem(props.listId, index);
    expanded.value = new Set(
        [...expanded.value].filter((place) => place !== index).map((place) => (place > index ? place - 1 : place))
    );
}

const itemList = ref<HTMLElement | null>(null);
useSortableList(itemList, {
    rowAttribute: 'data-list-item',
    handle: '[data-drag-handle]',
    onReorder: (from, to) => {
        designer.moveListItem(props.listId, from, to);
        expanded.value = new Set([...expanded.value].map((place) => placeAfterMove(place, from, to)));
    }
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

.list-properties__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
