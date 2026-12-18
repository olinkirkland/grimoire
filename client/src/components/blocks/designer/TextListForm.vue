<template>
    <div class="flex flex-col gap-5" data-designer-form="text-list">
        <TextInput
            :label="t('Designer.Field.label')"
            name="label"
            optional
            :value="fields.label"
            @update="set('label', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.count')"
            name="count"
            :min="1"
            :value="fields.count"
            @update="set('count', $event)"
        />
        <CheckboxInput
            :label="t('Designer.Field.growable')"
            name="growable"
            :value="fields.growable"
            @update="set('growable', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.max')"
            name="max"
            optional
            :min="1"
            :hint="t('Designer.Field.max-hint')"
            :value="fields.max"
            @update="set('max', $event)"
        />
        <StringListInput
            :label="t('Designer.Field.placeholders')"
            name="placeholders"
            optional
            :value="fields.placeholders"
            @update="set('placeholders', $event.length ? $event : undefined)"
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
import CheckboxInput from '@/components/designer/fields/CheckboxInput.vue';
import NumberInput from '@/components/designer/fields/NumberInput.vue';
import StringListInput from '@/components/designer/fields/StringListInput.vue';
import TextInput from '@/components/designer/fields/TextInput.vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of a `text-list` block: `count` inputs, optionally growable up to `max`.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
</script>
