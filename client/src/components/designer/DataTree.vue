<template>
    <ul class="flex flex-col gap-1.5" data-data-tree>
        <template v-for="(row, at) in rows" :key="row.key">
            <li
                v-if="ruleBefore(at)"
                class="data-tree__rule my-1.5"
                :style="{ '--depth': row.depth }"
                role="separator"
                data-core-rule
            ></li>
            <li
                v-if="row.type === 'header'"
                class="data-tree__header small-heading muted px-3 pt-2.5"
                :style="{ '--depth': row.depth }"
                :data-data-header="row.path"
            >
                {{ row.segment }}
            </li>
            <li
                v-else-if="ticked"
                class="data-tree__header data-tree__tick hover-fill flex items-center px-3"
                :style="{ '--depth': row.depth }"
                :data-data-item="row.item.key"
                :data-kind="row.item.kind"
            >
                <CheckboxInput
                    :label="nameOf(row.item)"
                    :name="`tick-${row.item.key}`"
                    :value="ticked.includes(row.item.id)"
                    @update="emit('select', row.item)"
                >
                    <template #icon><DataKindIcon :item="row.item" /></template>
                </CheckboxInput>
            </li>
            <RailListItem
                v-else
                class="data-tree__row"
                compact
                :style="{ '--depth': row.depth }"
                :indent="row.depth > 0"
                :label="nameOf(row.item)"
                :current="isCurrent?.(row.item) ?? false"
                aria-current="true"
                select-action="select-data"
                :data-data-item="row.item.key"
                :data-kind="row.item.kind"
                @select="emit('select', row.item)"
            >
                <template #icon><DataKindIcon :item="row.item" /></template>
                <template v-if="row.item.kind === 'talent' && row.item.page" #end>
                    <Badge data-talent-page-badge>{{ t('Designer.Data.page-badge') }}</Badge>
                </template>
            </RailListItem>
        </template>
    </ul>
</template>

<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import { dataTreeRows } from '@/utils/designer/data-tree';
import { isCoreItem, type DataItem } from '@/utils/designer/designer-data';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import DataKindIcon from './DataKindIcon.vue';
import RailListItem from './RailListItem.vue';

// Data items (already sorted and filtered) as a list, shared by the Data panel and the list picker. Dots in ids group
// items under small muted category headers (`spells.fire.bolt` under `spells`, then `fire`), the items indented with
// dot leaders; headers are labels, not buttons. Core talents are set apart from the rest by a rule, and a talent with
// a page shows a Page badge. A click on an item emits `select`. With `ticked` (the ids chosen so far) each item is a
// checkbox instead, and `select` means its tick was clicked.
const props = defineProps<{
    items: readonly DataItem[];
    isCurrent?: (item: DataItem) => boolean;
    ticked?: readonly string[];
}>();
const emit = defineEmits<{ select: [item: DataItem] }>();
const { t } = useI18n();

const rows = computed(() => dataTreeRows(props.items));

function nameOf(item: DataItem): string {
    return item.name || t(`Designer.Data.untitled.${item.kind}`);
}

/** Whether the rule between core talents and the rest goes above the row at `at`. */
function ruleBefore(at: number): boolean {
    const row = rows.value[at];
    const before = rows.value[at - 1];
    return (
        row.type === 'item' &&
        before?.type === 'item' &&
        before.depth === row.depth &&
        isCoreItem(before.item) &&
        !isCoreItem(row.item)
    );
}
</script>

<style scoped lang="scss">
.data-tree__rule {
    margin-left: calc(var(--depth, 0) * 1.6rem);
    border-top: 1px solid var(--surface-border);
}

.data-tree__row {
    margin-left: calc(max(var(--depth, 0) - 1, 0) * 1.6rem);
}

.data-tree__header {
    margin-left: calc(var(--depth, 0) * 1.6rem);
}

.data-tree__tick {
    min-height: var(--control-height);
    border-radius: var(--radius);
}
</style>
