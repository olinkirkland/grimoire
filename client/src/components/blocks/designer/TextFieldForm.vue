<template>
    <div class="flex flex-col gap-5" data-designer-form="text-field">
        <TextInput
            :label="t('Designer.Field.label')"
            name="label"
            :value="fields.label"
            @update="set('label', $event)"
        />
        <TextInput
            :label="t('Designer.Field.placeholder')"
            name="placeholder"
            optional
            :value="fields.placeholder"
            @update="set('placeholder', $event)"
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
import TextInput from '@/components/designer/fields/TextInput.vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of a `text-field` block: one labelled input.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
</script>
