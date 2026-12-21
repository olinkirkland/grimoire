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
                :value="designer.dataQuery"
                @update="designer.setDataQuery($event ?? '')"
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
                <template v-for="(item, at) in shown" :key="item.key">
                    <li
                        v-if="at > 0 && isCoreItem(shown[at - 1]) && !isCoreItem(item)"
                        class="data-panel__rule"
                        role="separator"
                        data-core-rule
                    ></li>
                    <RailListItem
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
                                v-if="item.kind === 'talent'"
                                :core="item.core"
                                :label="t(item.core ? 'Create.Talents.core-talent' : 'Create.Talents.talent')"
                            />
                            <i
                                v-else
                                :class="item.kind === 'path' ? 'fas fa-route' : 'fas fa-list'"
                                :title="t(`Designer.Data.kind.${item.kind}`)"
                            ></i>
                        </template>
                        <template v-if="item.kind === 'talent' && item.page" #end>
                            <Badge data-talent-page-badge>{{ t('Designer.Data.page-badge') }}</Badge>
                        </template>
                    </RailListItem>
                </template>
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
    isCoreItem,
    isSelectedData,
    sortedDataItems,
    type DataItem,
    type DataKind
} from '@/utils/designer-data';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import NewItemModal from './NewItemModal.vue';
import RailListItem from './RailListItem.vue';

// Data mode of the left panel: the category chips (paths, talents, lists; one at a time) and a
// search box (by name or tag; a tag chip in a form fills it) above a scrolling list of that category sorted by name (talents: core first, a rule, then the rest; a talent with a page shows a Page badge). An empty
// category shows an add button where the list would be. New Data (a dialog: pick path, talent or list, type a name)
// is pinned at the bottom. Something in the list is always selected; its form fills the
// wide properties panel.
const { t } = useI18n();
const designer = useDesignerStore();

const NEW_KINDS: DataKind[] = ['path', 'talent', 'list'];
const showNew = ref(false);
const items = computed(() => (designer.draft ? dataItems(designer.draft) : []));
const listed = computed(() => sortedDataItems(items.value, designer.dataFilter));
const shown = computed(() => filterDataItems(items.value, designer.dataFilter, designer.dataQuery));
/** The dialog starts on the listed category. */
const initialKind = computed((): DataKind => designer.dataFilter);

function select(item: DataItem) {
    if (item.kind === 'path') designer.selectPath(item.index);
    else if (item.kind === 'list') designer.selectList(item.id);
    else designer.selectTalent(item.index);
}

function create(kind: DataKind, name: string) {
    showNew.value = false;
    designer.setDataQuery('');
    designer.addData(kind, name);
}
</script>

<style scoped lang="scss">
.data-panel__foot {
    border-top: 1px solid var(--surface-border);
}

.data-panel__rule {
    border-top: 1px solid var(--surface-border);
    margin: 0.4rem 0;
}

.data-panel__empty {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
