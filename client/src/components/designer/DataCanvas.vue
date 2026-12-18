<template>
    <div class="data-canvas flex flex-col gap-6 mx-auto w-full" data-data-canvas>
        <p v-if="!selected" class="data-canvas__note" data-data-hint>{{ t('Designer.Data.hint') }}</p>
        <template v-else-if="selected.kind === 'path'">
            <Card v-if="path" data-path-preview>
                <h3>{{ path.name }}</h3>
                <em v-if="path.also" class="data-canvas__also">{{
                    t('Designer.Catalog.also', { names: path.also })
                }}</em>
                <RichText :text="path.description" />
            </Card>
            <p v-else class="data-canvas__note" data-data-broken>{{ t('Designer.Data.broken.path') }}</p>
        </template>
        <template v-else-if="selected.kind === 'talent'">
            <template v-if="talent">
                <TalentCard :talent="talent" :path-name="talentPathName" chosen data-talent-preview />
                <div v-if="talentHasPage" class="flex justify-center">
                    <Button data-action="open-talent-page" @click="designer.selectTalentPage(selected.index)">
                        <i class="fas fa-file-alt"></i>
                        <span>{{ t('Designer.Data.open-page') }}</span>
                    </Button>
                </div>
            </template>
            <p v-else class="data-canvas__note" data-data-broken>{{ t('Designer.Data.broken.talent') }}</p>
        </template>
        <template v-else-if="selected.kind === 'table'">
            <TableCard
                v-if="table"
                :title="table.label ?? selected.id"
                :items="table.entries.map(entryLabel)"
                data-table-preview
            >
                <template #item="{ item }">{{ item }}</template>
            </TableCard>
            <p v-else class="data-canvas__note" data-data-broken>{{ t('Designer.Data.broken.table') }}</p>
        </template>
    </div>
</template>

<script setup lang="ts">
import { talentPath } from '@/utils/path-talents';
import TalentCard from '@/components/blocks/player/TalentCard.vue';
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import RichText from '@/components/ui/RichText.vue';
import TableCard from '@/components/ui/TableCard.vue';
import { entryLabel } from '@/schema/table';
import { useDesignerStore } from '@/store/designer-store';
import { hasTalentPage, itemRecord, rawItemId, rawItemName, rawItems } from '@/utils/designer-catalog';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// The canvas in Data mode: the selected path (as stored), talent or table as players see it. Talents and tables
// come from the draft world, which leaves out an item with problems, so a note shows instead. A talent with a page
// links to it.
const { t } = useI18n();
const designer = useDesignerStore();

const world = computed(() => designer.loaded?.world ?? null);
const selected = computed(() => {
    const selection = designer.selection;
    return selection && selection.kind !== 'block' ? selection : null;
});

/** The stored id of the selected path or talent. */
const selectedId = computed(() => {
    const current = selected.value;
    if (!designer.draft || !current || current.kind === 'table') return '';
    return rawItemId(rawItems(designer.draft, current.kind === 'path' ? 'paths' : 'talents')[current.index]);
});

/** The selected path as stored: shown even while it has problems (a new path has no talents yet). */
const path = computed(() => {
    const current = selected.value;
    const raw = designer.draft && current?.kind === 'path' ? rawItems(designer.draft, 'paths')[current.index] : null;
    const record = itemRecord(raw);
    const text = (value: unknown) => (typeof value === 'string' ? value : '');
    return { name: rawItemName(raw), also: text(record.also), description: text(record.description) };
});
const talent = computed(() =>
    selected.value?.kind === 'talent'
        ? (world.value?.talents.find((item) => item.id === selectedId.value) ?? null)
        : null
);
const talentPathName = computed(() =>
    world.value && talent.value ? (talentPath(world.value, talent.value.id)?.name ?? '') : ''
);
const talentHasPage = computed(() => {
    const current = selected.value;
    return (
        !!designer.draft &&
        current?.kind === 'talent' &&
        hasTalentPage(rawItems(designer.draft, 'talents')[current.index])
    );
});
const table = computed(() => {
    const current = selected.value;
    return current?.kind === 'table' ? (world.value?.tables[current.id] ?? null) : null;
});
</script>

<style scoped lang="scss">
.data-canvas {
    max-width: 96rem;
}

.data-canvas__note {
    background-color: var(--overlay);
    font-style: italic;
    color: var(--text);
    padding: 1rem 2rem;
    margin: auto auto;
    border-radius: 99px;
}

.data-canvas__also {
    font-size: 1.4rem;
    color: var(--surface-dark);
}
</style>
