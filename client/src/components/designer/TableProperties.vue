<template>
    <section class="flex flex-col gap-5" data-table-properties>
        <div class="flex items-center justify-between gap-3">
            <h3 class="table-properties__title">{{ t('Designer.Table.title') }}</h3>
            <CloseButton @click="designer.clearSelection()" />
        </div>
        <form class="flex flex-col gap-3" @submit.prevent>
            <TextInput
                :label="t('Designer.Table.name')"
                name="name"
                :value="label"
                @update="designer.renameTable(tableId, $event ?? '')"
            />
            <Badge v-if="crucible" data-crucible-tag>{{ t('Designer.Data.crucible') }}</Badge>
        </form>
        <p class="table-properties__note">{{ t('Designer.Table.id', { id: tableId }) }}</p>
        <p class="table-properties__note" data-table-read-only>{{ t('Designer.Table.read-only') }}</p>
        <details class="table-properties__details" open>
            <summary class="table-properties__summary">{{ t('Designer.Drawer.json') }}</summary>
            <pre class="table-properties__json mt-2.5 p-3 overflow-auto" data-table-json>{{ json }}</pre>
        </details>
    </section>
</template>

<script setup lang="ts">
import Badge from '@/components/ui/Badge.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { itemRecord } from '@/utils/designer-catalog';
import { crucibleTableIds, rawTables } from '@/utils/designer-data';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import CloseButton from './DrawerCloseButton.vue';

// A table in the drawer, read-only for now (there is no table form yet): its name, whether a crucible rolls on it,
// its id and its stored JSON.
const props = defineProps<{ tableId: string }>();
const { t } = useI18n();
const designer = useDesignerStore();

const raw = computed(() => (designer.draft ? rawTables(designer.draft)[props.tableId] : undefined));
const label = computed(() => itemRecord(raw.value).label);
const crucible = computed(() => !!designer.draft && crucibleTableIds(designer.draft).has(props.tableId));
const json = computed(() => JSON.stringify(raw.value, null, 4));
</script>

<style scoped lang="scss">
.table-properties__title,
.table-properties__summary {
    font-size: 1.2rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.table-properties__summary {
    cursor: pointer;
}

.table-properties__note {
    font-size: 1.4rem;
    font-style: italic;
    color: var(--surface-dark);
}

.table-properties__json {
    font-family: monospace;
    font-size: 1.2rem;
    background-color: var(--overlay);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
}
</style>
