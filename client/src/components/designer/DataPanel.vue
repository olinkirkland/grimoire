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
                :placeholder="t('Designer.Data.search-placeholder')"
                :value="query"
                @update="query = $event ?? ''"
            />
        </div>
        <div class="grow min-h-0 overflow-y-auto px-3 pb-3">
            <div v-if="!listed.length" class="flex flex-col gap-3 px-3" data-data-empty>
                <p class="data-panel__empty">{{ t('Designer.Data.empty-cta') }}</p>
                <Button primary full-width data-action="add-first" @click="showNew = true">
                    <i class="fas fa-plus-circle"></i>
                    <span>{{ t('Designer.Data.new') }}</span>
                </Button>
            </div>
            <p v-else-if="!shown.length" class="data-panel__empty px-3" data-data-no-match>
                {{ t('Designer.Data.no-match') }}
            </p>
            <ul class="flex flex-col gap-1.5">
                <RailListItem
                    v-for="item in shown"
                    :key="item.key"
                    :label="item.name || t(`Designer.Data.untitled.${item.kind}`)"
                    :current="isSelectedData(item, designer.selection)"
                    aria-current="true"
                    select-action="select-data"
                    :data-data-item="item.key"
                    :data-kind="item.kind"
                    @select="select(item)"
                >
                    <template #icon>
                        <TalentIcon
                            v-if="item.kind === 'core' || item.kind === 'talent'"
                            :core="item.kind === 'core'"
                            :label="t(item.kind === 'core' ? 'Create.Talents.core-talent' : 'Create.Talents.talent')"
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
                    <template v-else-if="(item.kind === 'core' || item.kind === 'talent') && item.page" #end>
                        <i class="fas fa-file-alt" :title="t('Designer.Data.has-page')" data-talent-page-icon></i>
                    </template>
                </RailListItem>
            </ul>
        </div>
        <div class="data-panel__foot p-3">
            <Button primary full-width data-action="new-data" @click="showNew = true">
                <i class="fas fa-plus-circle"></i>
                <span>{{ t('Designer.Data.new') }}</span>
            </Button>
        </div>
        <NewItemModal
            :open="showNew"
            :title="t('Designer.Data.new-title')"
            :kinds="NEW_KINDS"
            :initial-kind="initialKind"
            @close="showNew = false"
            @create="create"
        />
    </div>
</template>

<script setup lang="ts">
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
    isSelectedData,
    sortedDataItems,
    type DataItem,
    type DataKind
} from '@/utils/designer-data';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import NewItemModal from './NewItemModal.vue';
import RailListItem from './RailListItem.vue';

// Data mode of the left panel: the category chips (paths, core talents, talents, tables; one at a time) and a
// search box above a scrolling list of that category sorted by name (a table a crucible rolls on is tagged, a talent with a page shows a page icon). An empty
// category shows an add button where the list would be. New Data (a dialog: pick path, talent or table, type a name)
// is pinned at the bottom. Something in the list is always selected; its form fills the
// wide properties panel.
const { t } = useI18n();
const designer = useDesignerStore();

const NEW_KINDS: DataKind[] = ['path', 'talent', 'table'];
const query = ref('');
const showNew = ref(false);
const items = computed(() => (designer.draft ? dataItems(designer.draft) : []));
const listed = computed(() => sortedDataItems(items.value, designer.dataFilter));
const shown = computed(() => filterDataItems(items.value, designer.dataFilter, query.value));
/** The dialog starts on the listed category (a core talent is made as a talent). */
const initialKind = computed((): DataKind => (designer.dataFilter === 'core' ? 'talent' : designer.dataFilter));

function select(item: DataItem) {
    if (item.kind === 'path') designer.selectPath(item.index);
    else if (item.kind === 'table') designer.selectTable(item.id);
    else designer.selectTalent(item.index);
}

function create(kind: DataKind, name: string) {
    showNew.value = false;
    query.value = '';
    designer.addData(kind, name);
}
</script>

<style scoped lang="scss">
.data-panel__foot {
    border-top: 1px solid var(--surface-border);
}

.data-panel__empty {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
