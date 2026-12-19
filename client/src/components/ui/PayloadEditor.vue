<template>
    <ListEditor
        :label="t('Designer.ListItem.payload')"
        :hint="t('Designer.ListItem.payload-hint')"
        :items="rows"
        :create="newRow"
        :add-label="t('Designer.ListItem.add-payload')"
        name="payload"
        optional
        @update="emitRows($event as Row[])"
    >
        <template #default="{ item, index, set }">
            <RefSelect
                :value="(item as Row)[0]"
                :options="bindOptions"
                :aria-label="t('Designer.ListItem.payload-bind', { n: index + 1 })"
                @update="set([$event ?? '', (item as Row)[1]])"
            />
            <StringListInput
                :label="t('Designer.ListItem.payload-values')"
                :value="(item as Row)[1]"
                :add-label="t('Designer.ListItem.add-value')"
                @update="set([(item as Row)[0], $event])"
            />
        </template>
    </ListEditor>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ListEditor from './ListEditor.vue';
import RefSelect from './RefSelect.vue';
import StringListInput from './StringListInput.vue';

// A list item's payload: what picking the item writes into other fields, one row per bind with its values (e.g.
// a background's three wises). Emits the whole payload, or `undefined` once the last row is removed.
type Row = [bind: string, value: unknown];

const props = defineProps<{ value?: Record<string, unknown>; bindOptions: readonly string[] }>();
const emit = defineEmits<{ update: [payload: Record<string, unknown> | undefined] }>();
const { t } = useI18n();

const rows = computed<Row[]>(() => Object.entries(props.value ?? {}));

/** A new row writes into the first bind no row uses yet (or nowhere, until one is chosen). */
function newRow(): Row {
    const used = new Set(rows.value.map(([bind]) => bind));
    return [props.bindOptions.find((bind) => !used.has(bind)) ?? '', []];
}

function emitRows(next: Row[]) {
    emit('update', next.length ? Object.fromEntries(next) : undefined);
}
</script>
