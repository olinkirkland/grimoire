<template>
    <div class="flex flex-col gap-3" data-designer-form="text-field">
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
        <TextSuggestionFields :value="fields.suggestion" @update="set('suggestion', $event)" />
        <RequiredField :value="fields.required" @update="set('required', $event)" />
        <TextInput
            :label="t('Designer.Field.bind')"
            name="bind"
            :hint="t('Designer.Field.text-bind-hint')"
            :value="fields.bind"
            @update="set('bind', $event)"
        />
    </div>
</template>

<script setup lang="ts">
import TextInput from '@/components/ui/TextInput.vue';
import { useI18n } from 'vue-i18n';
import RequiredField from './RequiredField.vue';
import TextSuggestionFields from './TextSuggestionFields.vue';
import { useBlockForm } from './use-block-form';

// The designer form of a `text-field` block: one labeled input.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
</script>
