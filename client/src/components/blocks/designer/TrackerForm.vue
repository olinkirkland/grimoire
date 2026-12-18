<template>
    <div class="flex flex-col gap-5" data-designer-form="tracker">
        <TextInput
            :label="t('Designer.Field.label')"
            name="label"
            :value="fields.label"
            @update="set('label', $event)"
        />
        <SelectInput
            :label="t('Designer.Field.kind')"
            name="kind"
            :options="kinds"
            :value="fields.kind"
            @update="set('kind', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.tracker-count')"
            name="count"
            :min="0"
            :value="fields.count"
            @update="set('count', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.growth')"
            name="growth"
            optional
            :min="0"
            :hint="t('Designer.Field.growth-hint')"
            :value="fields.growth"
            @update="set('growth', $event)"
        />
        <TextInput
            :label="t('Designer.Field.bind')"
            name="bind"
            optional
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
import SelectInput from '@/components/designer/fields/SelectInput.vue';
import TextInput from '@/components/designer/fields/TextInput.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of a `tracker` block: boxes (with growth boxes), a die pool or a counter.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);

const kinds = computed(() =>
    (['boxes', 'pool', 'counter'] as const).map((value) => ({ value, label: t(`Designer.Kind.${value}`) }))
);
</script>
