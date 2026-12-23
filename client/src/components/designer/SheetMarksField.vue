<template>
    <ListEditor
        :label="t('Designer.Sheet.Box.rows')"
        :items="rows"
        :min="1"
        :create="newRow"
        :add-label="t('Designer.Sheet.Box.add-row')"
        name="rows"
        @update="emit('update', $event)"
    >
        <template #default="{ item, index, set }">
            <TextInput
                :label="t('Designer.Sheet.Box.label')"
                name="row-label"
                optional
                :value="field(item, 'label')"
                @update="set(setField(item, 'label', $event))"
            />
            <SelectInput
                :label="t('Designer.Sheet.Box.shape')"
                name="row-shape"
                optional
                :options="shapes"
                :value="field(item, 'shape')"
                @update="set(setField(item, 'shape', $event))"
            />
            <NumberInput
                :label="`${t('Designer.Sheet.Box.count')} (${index + 1})`"
                name="row-count"
                :min="1"
                :max="50"
                :value="field(item, 'count')"
                @update="set(setField(item, 'count', $event))"
            />
        </template>
    </ListEditor>
</template>

<script setup lang="ts">
import ListEditor from '@/components/ui/ListEditor.vue';
import NumberInput from '@/components/ui/NumberInput.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { blockRecord, setField } from '@/utils/block-fields';
import { useI18n } from 'vue-i18n';

// The rows of a Marks box: each a label, boxes or circles and how many. A row is as stored (it may be unfinished
// or hold keys this form doesn't know, which stay). Remove is off at the last row, which the schema requires.
defineProps<{ rows: readonly unknown[] }>();
const emit = defineEmits<{ update: [rows: unknown[]] }>();
const { t } = useI18n();

const shapes = ['box', 'circle'].map((value) => ({ value, label: t(`Designer.Sheet.Box.shapes.${value}`) }));
const field = (row: unknown, key: string) => blockRecord(row)[key];
const newRow = () => ({ count: 5 });
</script>
