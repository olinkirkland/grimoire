<template>
    <div class="flex flex-col gap-5" data-designer-form="stats">
        <ListEditor
            :label="t('Designer.Field.stats')"
            name="stats"
            :items="listValue(fields.stats)"
            :create="() => ({ id: '', label: '' })"
            :add-label="t('Designer.Field.add-stat')"
            @update="set('stats', $event.length ? $event : undefined)"
        >
            <template #default="{ item, set: setStat }">
                <TextInput
                    :label="t('Designer.Field.stat-label')"
                    :value="blockRecord(item).label"
                    @update="setStat(setField(item, 'label', $event ?? ''))"
                />
                <TextInput
                    :label="t('Designer.Field.stat-id')"
                    :value="blockRecord(item).id"
                    @update="setStat(setField(item, 'id', $event ?? ''))"
                />
                <TextInput
                    :label="t('Designer.Field.stat-description')"
                    optional
                    :value="blockRecord(item).description"
                    @update="setStat(setField(item, 'description', $event))"
                />
            </template>
        </ListEditor>
        <NumberInput
            :label="t('Designer.Field.base')"
            name="base"
            :min="0"
            :value="fields.base"
            @update="set('base', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.points')"
            name="points"
            :min="0"
            :value="fields.points"
            @update="set('points', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.stat-max')"
            name="max"
            :min="0"
            :value="fields.max"
            @update="set('max', $event)"
        />
        <TextInput
            :label="t('Designer.Field.bind')"
            name="bind"
            :hint="t('Designer.Field.bind-hint')"
            :value="fields.bind"
            @update="set('bind', $event)"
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
import ListEditor from '@/components/designer/fields/ListEditor.vue';
import NumberInput from '@/components/designer/fields/NumberInput.vue';
import TextInput from '@/components/designer/fields/TextInput.vue';
import { blockRecord, listValue, setField } from '@/utils/block-fields';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of a `stats` block: the stats (id, label, description), the base, the points to spend and the max.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
</script>
