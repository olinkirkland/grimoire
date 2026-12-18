<template>
    <div class="flex flex-col gap-5" data-designer-form="plus-minus">
        <TextInput
            :label="t('Designer.Field.label')"
            name="label"
            optional
            :value="fields.label"
            @update="set('label', $event)"
        />
        <RefInput
            :label="t('Designer.Field.source')"
            name="source"
            :options="sources"
            :hint="t('Designer.Field.sources-hint')"
            :value="fields.source"
            @update="set('source', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.plus')"
            name="plus"
            :min="0"
            :value="fields.plus"
            @update="set('plus', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.minus')"
            name="minus"
            :min="0"
            :value="fields.minus"
            @update="set('minus', $event)"
        />
        <TextInput
            :label="t('Designer.Field.plus-label')"
            name="plusLabel"
            optional
            :value="fields.plusLabel"
            @update="set('plusLabel', $event)"
        />
        <TextInput
            :label="t('Designer.Field.minus-label')"
            name="minusLabel"
            optional
            :value="fields.minusLabel"
            @update="set('minusLabel', $event)"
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
import NumberInput from '@/components/designer/fields/NumberInput.vue';
import RefInput from '@/components/designer/fields/RefInput.vue';
import TextInput from '@/components/designer/fields/TextInput.vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm, useDraftRefs } from './use-block-form';

// The designer form of a `plus-minus` block: pick `plus` options "you are" and `minus` "you aren't" from one source.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
const { sources } = useDraftRefs(props);
</script>
