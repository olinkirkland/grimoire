<template>
    <div class="flex flex-col grow min-h-0" data-data-panel>
        <div class="flex flex-col gap-3 px-3 pb-3">
            <ButtonBar full-width data-data-filters>
                <Button
                    v-for="option in DATA_KINDS"
                    :key="option"
                    :pressed="designer.dataFilter === option"
                    :aria-pressed="designer.dataFilter === option"
                    :data-filter="option"
                    @click="designer.setDataFilter(option)"
                >
                    {{ t(`Designer.Data.filter.${option}`) }}
                </Button>
            </ButtonBar>
            <TextInput
                :label="t('Designer.Data.search')"
                name="data-search"
                :placeholder="
                    designer.dataFilter === 'list'
                        ? t('Designer.Data.search-placeholder-list')
                        : t('Designer.Data.search-placeholder')
                "
                :value="designer.dataQuery"
                @update="designer.setDataQuery($event ?? '')"
            />
        </div>
        <div class="grow min-h-0 overflow-y-auto px-3 pb-3">
            <div v-if="!listed.length" class="flex flex-col gap-3 px-3" data-data-empty>
                <EmptyMessage>{{ t('Designer.Data.empty-cta') }}</EmptyMessage>
                <Button primary full-width data-action="add-first" @click="create">
                    <i class="fas fa-plus-circle"></i>
                    <span>{{ t(`Designer.Data.new.${designer.dataFilter}`) }}</span>
                </Button>
            </div>
            <EmptyMessage v-else-if="!shown.length" class="px-3" data-data-no-match>
                {{ t('Designer.Data.no-match') }}
            </EmptyMessage>
            <DataTree
                :items="shown"
                :is-current="(item) => isSelectedData(item, designer.selection)"
                @select="select"
            />
        </div>
        <div class="data-panel__foot p-3">
            <Button primary full-width data-action="new-data" :data-kind="designer.dataFilter" @click="create">
                <i class="fas fa-plus-circle"></i>
                <span>{{ t(`Designer.Data.new.${designer.dataFilter}`) }}</span>
            </Button>
        </div>
    </div>
</template>

<script setup lang="ts">
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import EmptyMessage from '@/components/ui/EmptyMessage.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import {
    DATA_KINDS,
    dataItems,
    filterDataItems,
    isSelectedData,
    sortedDataItems,
    type DataItem
} from '@/utils/designer/designer-data';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import DataTree from './DataTree.vue';

// Data mode of the left panel: the category chips (paths, talents, lists; one at a time) and a search box (by name, id
// or a path's or talent's tag; a tag chip in a form fills it) above a scrolling list of that category (`DataTree`)
// sorted by name (talents: core first). An empty category shows an add button where the list would be. A search lists
// what matches under their headers. New Path, New Talent or New List (following the category; it adds an "Untitled …"
// item at once and selects it) is pinned at the bottom. Something in the list is always selected; its form fills the
// canvas and its name and id the drawer.
const { t } = useI18n();
const designer = useDesignerStore();

const items = computed(() => (designer.draft ? dataItems(designer.draft) : []));
const listed = computed(() => sortedDataItems(items.value, designer.dataFilter));
const shown = computed(() => filterDataItems(items.value, designer.dataFilter, designer.dataQuery));

function select(item: DataItem) {
    if (item.kind === 'path') designer.selectPath(item.index);
    else if (item.kind === 'list') designer.selectList(item.id);
    else designer.selectTalent(item.index);
}

/** Adds an "Untitled …" item of the listed category straight away and selects it. */
function create() {
    designer.setDataQuery('');
    designer.addData(designer.dataFilter);
}
</script>

<style scoped lang="scss">
.data-panel__foot {
    border-top: 1px solid var(--surface-border);
}
</style>
