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
                <p class="data-panel__empty">{{ t('Designer.Data.empty-cta') }}</p>
                <Button primary full-width data-action="add-first" @click="create">
                    <i class="fas fa-plus-circle"></i>
                    <span>{{ t(`Designer.Data.new.${designer.dataFilter}`) }}</span>
                </Button>
            </div>
            <p v-else-if="!shown.length" class="data-panel__empty px-3" data-data-no-match>
                {{ t('Designer.Data.no-match') }}
            </p>
            <ul class="flex flex-col gap-1.5">
                <template v-for="(row, at) in rows" :key="row.key">
                    <li
                        v-if="ruleBefore(at)"
                        class="data-panel__rule"
                        :style="{ '--depth': row.depth }"
                        role="separator"
                        data-core-rule
                    ></li>
                    <li
                        v-if="row.type === 'header'"
                        class="data-panel__header px-3"
                        :style="{ '--depth': row.depth }"
                        :data-data-header="row.path"
                    >
                        {{ row.segment }}
                    </li>
                    <RailListItem
                        v-else
                        class="data-panel__row"
                        :style="{ '--depth': row.depth }"
                        :indent="row.depth > 0"
                        :label="row.item.name || t(`Designer.Data.untitled.${row.item.kind}`)"
                        :current="isSelectedData(row.item, designer.selection)"
                        aria-current="true"
                        select-action="select-data"
                        :data-data-item="row.item.key"
                        :data-kind="row.item.kind"
                        @select="select(row.item)"
                    >
                        <template #icon>
                            <TalentIcon
                                v-if="row.item.kind === 'talent'"
                                :core="row.item.core"
                                :label="t(row.item.core ? 'Create.Talents.core-talent' : 'Create.Talents.talent')"
                            />
                            <i
                                v-else
                                :class="row.item.kind === 'path' ? 'fas fa-route' : 'fas fa-shapes'"
                                role="img"
                                :aria-label="t(`Designer.Data.kind.${row.item.kind}`)"
                                v-tooltip="t(`Designer.Data.kind.${row.item.kind}`)"
                            ></i>
                        </template>
                        <template v-if="row.item.kind === 'talent' && row.item.page" #end>
                            <Badge data-talent-page-badge>{{ t('Designer.Data.page-badge') }}</Badge>
                        </template>
                    </RailListItem>
                </template>
            </ul>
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
import { vTooltip } from '@/directives/tooltip';
import Badge from '@/components/ui/Badge.vue';
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import {
    DATA_KINDS,
    dataItems,
    filterDataItems,
    isCoreItem,
    isSelectedData,
    sortedDataItems,
    type DataItem
} from '@/utils/designer-data';
import { dataTreeRows } from '@/utils/data-tree';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import RailListItem from './RailListItem.vue';

// Data mode of the left panel: the category chips (paths, talents, lists; one at a time) and a
// search box (by name, id or a path's or talent's tag; a tag chip in a form fills it) above a scrolling list of that category sorted by name (talents: core first, a rule, then the rest; a talent with a page shows a Page badge). An empty
// category shows an add button where the list would be. Dots in ids group items under small muted category headers
// (`spells.fire.bolt` under `spells`, then `fire`), the items indented with dot leaders like talent pages under a
// step; headers are labels, not buttons. A search lists what matches under their headers. New Path, New Talent or New List (following the category;
// it adds an "Untitled …" item at once and selects it) is pinned at the bottom. Something in the list is always selected; its form fills the
// canvas and its name and id the drawer.
const { t } = useI18n();
const designer = useDesignerStore();

const items = computed(() => (designer.draft ? dataItems(designer.draft) : []));
const listed = computed(() => sortedDataItems(items.value, designer.dataFilter));
const shown = computed(() => filterDataItems(items.value, designer.dataFilter, designer.dataQuery));

const rows = computed(() => dataTreeRows(shown.value));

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

.data-panel__rule {
    margin-left: calc(var(--depth, 0) * 1.6rem);
}

.data-panel__rule {
    border-top: 1px solid var(--surface-border);
    margin-top: 0.4rem;
    margin-bottom: 0.4rem;
}

.data-panel__row {
    margin-left: calc(max(var(--depth, 0) - 1, 0) * 1.6rem);
}

.data-panel__header {
    margin-left: calc(var(--depth, 0) * 1.6rem);
    padding-top: 0.6rem;
    font-size: 1.1rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
    opacity: 70%;
}

.data-panel__empty {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
