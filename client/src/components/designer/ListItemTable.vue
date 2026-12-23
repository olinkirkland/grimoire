<template>
    <div class="list-table" role="table" :aria-label="t('Designer.ListData.items')" data-list-table>
        <div class="list-table__row list-table__head" role="row" :style="{ gridTemplateColumns: template }">
            <span v-for="column in columns" :key="column" class="list-table__cell px-2.5 py-2" role="columnheader">
                {{ t(`Designer.ListItem.column.${column}`) }}
            </span>
        </div>
        <div ref="body" class="list-table__body flex flex-col" role="rowgroup" data-list-items>
            <div
                v-for="(item, index) in items"
                :key="index"
                class="list-table__row list-table__item drag-host relative"
                :class="{ 'list-table__item--selected': index === selected }"
                role="row"
                :style="{ gridTemplateColumns: template }"
                tabindex="0"
                :aria-selected="index === selected"
                :data-list-item="index"
                @click="emit('select', index)"
                @keydown.enter.self.prevent="emit('select', index)"
                @keydown.space.self.prevent="emit('select', index)"
            >
                <!-- Over the row's left edge, in the gutter, as on canvas blocks; the only place a row is grabbed. -->
                <DragHandle class="list-table__handle" :item="item.label || item.id" />
                <span class="list-table__cell list-table__id px-2.5 py-4" role="cell" data-cell="id">
                    <span class="list-table__clamp">{{ item.id }}</span>
                </span>
                <span class="list-table__cell px-2.5 py-4" role="cell" data-cell="name">
                    <span class="list-table__clamp">{{ item.label }}</span>
                </span>
                <span v-if="hasDescription" class="list-table__cell px-2.5 py-4" role="cell" data-cell="description">
                    <span class="list-table__clamp">{{ item.description }}</span>
                </span>
                <span
                    v-if="hasPayload"
                    class="list-table__cell list-table__payload px-2.5 py-4"
                    role="cell"
                    data-cell="payload"
                >
                    <span class="list-table__clamp">{{ payloadPreview(item.payload) }}</span>
                </span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import DragHandle from '@/components/ui/DragHandle.vue';
import { listColumns, payloadPreview, type ListItemFields } from '@/utils/list-items';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useSortableList } from '@/composables/use-sortable';

// A list's items on the Data canvas as a table: id, name, description and payload (one line of JSON), each cell cut
// to two lines. Clicking a row (or Enter on it) selects it, and its fields open in the drawer. Rows reorder by the
// grip floating over their left edge.
const props = defineProps<{ items: ListItemFields[]; selected?: number }>();
const emit = defineEmits<{ select: [index: number]; reorder: [from: number, to: number] }>();
const { t } = useI18n();

// Description and payload get a column only while some item has one; id and name share the freed room.
const columns = computed(() => listColumns(props.items));
const hasDescription = computed(() => columns.value.includes('description'));
const hasPayload = computed(() => columns.value.includes('payload'));
// The id column never drops below a readable width; names get more room than the one-line payload preview.
const WIDTHS = {
    id: 'minmax(13rem, 1fr)',
    name: 'minmax(0, 1.6fr)',
    description: 'minmax(0, 2fr)',
    payload: 'minmax(0, 1fr)'
} as const;
const template = computed(() => columns.value.map((column) => WIDTHS[column]).join(' '));

const body = ref<HTMLElement | null>(null);
useSortableList(body, {
    rowAttribute: 'data-list-item',
    handle: '[data-drag-handle]',
    onReorder: (from, to) => emit('reorder', from, to),
    dropSpot: true
});
</script>

<style scoped lang="scss">
.list-table {
    font-size: 1.4rem;
}

.list-table__row {
    display: grid;
}

// Rows sit a little apart; the divider is drawn in the gap under each, so a hovered or selected row's border
// never touches it.
.list-table__body {
    gap: 0.6rem;
    padding-top: 0.6rem;
}

.list-table__head {
    font-size: 1.2rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
    border-bottom: 1px solid var(--surface-border);
}

.list-table__item {
    border: 1px solid transparent;
    border-radius: var(--radius);
    cursor: pointer;

    &::after {
        content: '';
        position: absolute;
        left: 0;
        right: 0;
        bottom: -0.4rem;
        height: 1px;
        background-color: var(--surface-border);
        pointer-events: none;
    }

    &:hover {
        border-color: var(--primary);
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 2px;
    }
}

.list-table__item--selected,
.list-table__item--selected:hover {
    background-color: var(--overlay);
    border-color: var(--primary-dark);
}

.list-table__handle {
    position: absolute;
    top: 50%;
    left: -2.4rem;
    width: 2rem;
    transform: translateY(-50%);
    padding: 0.8rem 0;
    color: var(--surface-dark);
    touch-action: none;
}

.list-table__cell {
    min-width: 0;
}

.list-table__clamp {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    overflow-wrap: anywhere;
}

// Ids wrap only where they already break (after hyphens), never mid-word; a longer one is cut by the clamp.
.list-table__id .list-table__clamp {
    overflow-wrap: normal;
    word-break: normal;
    hyphens: none;
}

.list-table__id,
.list-table__payload {
    font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
    font-size: 1.2rem;
}
</style>
