<template>
    <section class="data-canvas grow overflow-y-auto overflow-x-hidden p-6" data-data-canvas>
        <div class="data-canvas__column flex flex-col gap-6 mx-auto w-full">
            <div v-if="heading" class="flex flex-col gap-1">
                <h2 data-data-heading>{{ heading }}</h2>
                <p v-if="trail" class="data-canvas__id" data-data-id>
                    <small>{{ trail }}</small>
                </p>
            </div>
            <PathForm v-if="selection?.kind === 'path'" :key="`path-${selection.index}`" :index="selection.index" />
            <TalentForm
                v-else-if="selection?.kind === 'talent'"
                :key="`talent-${selection.index}`"
                :index="selection.index"
            />
            <ListProperties
                v-else-if="selection?.kind === 'list'"
                :key="`list-${selection.id}`"
                :list-id="selection.id"
            />
        </div>
    </section>
</template>

<script setup lang="ts">
import { useDesignerStore } from '@/store/designer-store';
import { dataItems, isSelectedData } from '@/utils/designer/designer-data';
import { idTrail } from '@/utils/designer/list-items';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ListProperties from './ListProperties.vue';
import PathForm from './PathForm.vue';
import TalentForm from './TalentForm.vue';

// The canvas in Data mode: the selected path's, talent's or list's form (all but its name and id, which are in the
// drawer) in a centered column under the item's name. It shares the drawer's surface color, so the two read as one.
const { t } = useI18n();
const designer = useDesignerStore();

const selection = computed(() => designer.selection);
const selectedItem = computed(() =>
    designer.draft ? dataItems(designer.draft).find((it) => isSelectedData(it, selection.value)) : undefined
);
const trail = computed(() => (selectedItem.value?.id ? idTrail(selectedItem.value.id) : ''));
const heading = computed(() => {
    const item = selectedItem.value;
    return item ? item.name || t(`Designer.Data.untitled.${item.kind}`) : '';
});
</script>

<style scoped lang="scss">
.data-canvas {
    background-color: var(--background);
}

.data-canvas__id {
    color: var(--surface-dark);
}

.data-canvas__column {
    max-width: 60rem;
}
</style>
