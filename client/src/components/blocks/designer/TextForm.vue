<template>
    <div class="flex flex-col gap-5" data-designer-form="text">
        <TextInput
            :label="t('Designer.Field.title')"
            name="title"
            optional
            :value="fields.title"
            @update="set('title', $event)"
        />
        <TextInput
            :label="t('Designer.Field.body')"
            name="body"
            multiline
            :hint="t('Designer.Field.markup-hint')"
            :value="fields.body"
            @update="set('body', $event)"
        />
        <SelectInput
            :label="t('Designer.Field.variant')"
            name="variant"
            optional
            :options="variants"
            :value="fields.variant"
            @update="set('variant', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.page')"
            name="page"
            optional
            :min="1"
            :value="fields.page"
            @update="set('page', $event)"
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
import SelectInput from '@/components/designer/fields/SelectInput.vue';
import TextInput from '@/components/designer/fields/TextInput.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of a `text` block: instructions, with an optional title, badge variant and page.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);

const variants = computed(() =>
    (['plain', 'advice', 'optional', 'example', 'growth'] as const).map((value) => ({
        value,
        label: t(`Designer.Variant.${value}`)
    }))
);
</script>
