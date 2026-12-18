<template>
    <div class="flex flex-col grow min-h-0" data-data-panel>
        <div class="flex flex-col gap-3 px-3 pb-3">
            <ButtonBar full-width data-data-filters>
                <Button
                    v-for="option in FILTERS"
                    :key="option"
                    :pressed="filter === option"
                    :aria-pressed="filter === option"
                    :data-filter="option"
                    @click="filter = option"
                >
                    {{ t(`Designer.Data.filter.${option}`) }}
                </Button>
            </ButtonBar>
            <TextInput
                :label="t('Designer.Data.search')"
                name="data-search"
                :placeholder="t('Designer.Data.search-placeholder')"
                :value="query"
                @update="query = $event ?? ''"
            />
        </div>
        <div class="grow min-h-0 overflow-y-auto px-3 pb-3">
            <p v-if="!shown.length" class="data-panel__empty px-3" data-data-empty>
                {{ t(items.length ? 'Designer.Data.no-match' : 'Designer.Data.empty') }}
            </p>
            <ul class="flex flex-col gap-1.5">
                <RailListItem
                    v-for="item in shown"
                    :key="item.key"
                    :label="item.name || t(`Designer.Data.untitled.${item.kind}`)"
                    :current="isCurrent(item)"
                    aria-current="true"
                    select-action="select-data"
                    :data-data-item="item.key"
                    :data-kind="item.kind"
                    @select="select(item)"
                >
                    <template #icon>
                        <TalentIcon
                            v-if="item.kind === 'talent'"
                            :core="item.core"
                            :label="t(item.core ? 'Create.Talents.core-talent' : 'Create.Talents.talent')"
                        />
                        <i
                            v-else
                            :class="item.kind === 'path' ? 'fas fa-route' : 'fas fa-table'"
                            :title="t(`Designer.Data.kind.${item.kind}`)"
                        ></i>
                    </template>
                    <template v-if="item.kind === 'table' && item.crucible" #end>
                        <Badge data-crucible-tag>{{ t('Designer.Data.crucible') }}</Badge>
                    </template>
                </RailListItem>
            </ul>
        </div>
        <div class="data-panel__foot flex flex-col gap-2 p-3" data-add-data>
            <p class="data-panel__add-title">{{ t('Designer.Data.add') }}</p>
            <ButtonBar full-width>
                <Button
                    v-for="kind in KINDS"
                    :key="kind"
                    :data-action="`add-${kind}`"
                    :disabled="kind === 'talent' && !hasPaths"
                    @click="designer.addData(kind)"
                >
                    <i class="fas fa-plus"></i>
                    <span>{{ t(`Designer.Data.kind.${kind}`) }}</span>
                </Button>
            </ButtonBar>
        </div>
    </div>
</template>

<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import TalentIcon from '@/components/ui/TalentIcon.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { rawItems } from '@/utils/designer-catalog';
import { dataItems, filterDataItems, type DataFilter, type DataItem, type DataKind } from '@/utils/designer-data';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import RailListItem from './RailListItem.vue';

// Data mode of the left panel: filter chips and a search box above a scrolling list of the draft's paths,
// talents and tables (a table a crucible rolls on is tagged), then Add data pinned at the bottom. Picking an item
// shows it on the canvas and its form in the drawer.
const { t } = useI18n();
const designer = useDesignerStore();

const FILTERS: DataFilter[] = ['all', 'path', 'talent', 'table'];
const KINDS: DataKind[] = ['path', 'talent', 'table'];

const filter = ref<DataFilter>('all');
const query = ref('');
const items = computed(() => (designer.draft ? dataItems(designer.draft) : []));
const shown = computed(() => filterDataItems(items.value, filter.value, query.value));
const hasPaths = computed(() => !!designer.draft && rawItems(designer.draft, 'paths').length > 0);

function isCurrent(item: DataItem): boolean {
    const selection = designer.selection;
    if (!selection || selection.kind !== item.kind) return false;
    return selection.kind === 'table'
        ? item.kind === 'table' && selection.id === item.id
        : 'index' in item && selection.index === item.index;
}

function select(item: DataItem) {
    if (item.kind === 'path') designer.selectPath(item.index);
    else if (item.kind === 'talent') designer.selectTalent(item.index);
    else designer.selectTable(item.id);
}
</script>

<style scoped lang="scss">
.data-panel__foot {
    border-top: 1px solid var(--surface-border);
}

.data-panel__add-title {
    font-size: 1.2rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.data-panel__empty {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
