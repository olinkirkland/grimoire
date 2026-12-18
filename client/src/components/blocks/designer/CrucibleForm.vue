<template>
    <div class="flex flex-col gap-5" data-designer-form="crucible">
        <TextInput
            :label="t('Designer.Field.label')"
            name="label"
            optional
            :value="fields.label"
            @update="set('label', $event)"
        />
        <StringListInput
            :label="t('Designer.Field.tables')"
            name="tables"
            :options="tables"
            :add-label="t('Designer.Field.add-table')"
            :value="fields.tables"
            @update="set('tables', $event.length ? $event : undefined)"
        />
        <RefInput
            :label="t('Designer.Field.target')"
            name="target"
            :options="binds"
            :hint="t('Designer.Field.target-hint')"
            :value="fields.target"
            @update="set('target', $event)"
        />
        <TextInput
            :label="t('Designer.Field.id')"
            name="id"
            optional
            :hint="t('Designer.Field.id-hint')"
            :value="fields.id"
            @update="set('id', $event)"
        />
    </div>
</template>

<script setup lang="ts">
import RefInput from '@/components/designer/fields/RefInput.vue';
import StringListInput from '@/components/designer/fields/StringListInput.vue';
import TextInput from '@/components/designer/fields/TextInput.vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm, useDraftRefs } from './use-block-form';

// The designer form of a `crucible` block: roll or pick a word from one or more tables into another block's field.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
const { binds, tables } = useDraftRefs(props);
</script>
