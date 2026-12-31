<template>
    <div class="flex flex-col gap-8" data-designer-form="plus-minus">
        <TextInput
            :label="t('Designer.Field.pick-prompt')"
            name="prompt"
            optional
            multiline
            markdown
            :variables="variables"
            :hint="t('Designer.Field.pick-prompt-hint')"
            :value="fields.prompt"
            @update="set('prompt', $event)"
        />
        <TextInput
            :label="t('Designer.Field.pick-example')"
            name="example"
            optional
            multiline
            markdown
            :variables="variables"
            :hint="t('Designer.Field.pick-example-hint')"
            :value="fields.example"
            @update="set('example', $event)"
        />
        <SourceField
            :label="t('Designer.Field.source')"
            name="source"
            :binds="binds"
            :value="fields.source"
            @update="set('source', $event || undefined)"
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
        <RequiredField :value="fields.required" @update="set('required', $event)" />
        <TextInput
            :label="t('Designer.Field.bind')"
            name="bind"
            :hint="t('Designer.Field.bind-hint')"
            :value="fields.bind"
            @update="set('bind', $event)"
        />
    </div>
</template>

<script setup lang="ts">
import NumberInput from '@/components/ui/NumberInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useI18n } from 'vue-i18n';
import RequiredField from './RequiredField.vue';
import SourceField from './SourceField.vue';
import { useBlockForm, useDraftRefs } from './use-block-form';
import { useDraftVariables } from './use-draft-variables';

// The designer form of a `plus-minus` ("Pick and Reject") block: a prompt and example, then `plus` options to pick
// and `minus` to reject from one source.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
const { binds } = useDraftRefs(props);
const variables = useDraftVariables();
</script>
