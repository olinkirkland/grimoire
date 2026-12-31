<template>
    <div class="flex flex-col gap-8" data-designer-form="path-picker">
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
import TextInput from '@/components/ui/TextInput.vue';
import { useI18n } from 'vue-i18n';
import RequiredField from './RequiredField.vue';
import { useBlockForm } from './use-block-form';

// The designer form of a `path-picker` block: only Required and the bind, since it always offers every path and takes one.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
</script>
