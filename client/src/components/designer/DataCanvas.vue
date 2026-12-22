<template>
    <section class="data-canvas grow overflow-y-auto overflow-x-hidden p-6" data-data-canvas>
        <div class="data-canvas__column flex flex-col gap-6 mx-auto w-full">
            <h2 v-if="heading" data-data-heading>{{ heading }}</h2>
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
import { dataItems, isSelectedData } from '@/utils/designer-data';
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
const heading = computed(() => {
    const item = designer.draft ? dataItems(designer.draft).find((it) => isSelectedData(it, selection.value)) : null;
    return item ? item.name || t(`Designer.Data.untitled.${item.kind}`) : '';
});
</script>

<style scoped lang="scss">
.data-canvas {
    background-color: var(--background);
}

.data-canvas__column {
    max-width: 60rem;
}
</style>
