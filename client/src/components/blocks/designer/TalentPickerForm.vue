<template>
    <div class="flex flex-col gap-5" data-designer-form="talent-picker">
        <TextInput
            :label="t('Designer.Field.label')"
            name="label"
            optional
            :value="fields.label"
            @update="set('label', $event)"
        />
        <RefInput
            :label="t('Designer.Field.path-from')"
            name="pathFrom"
            :options="binds"
            :hint="t('Designer.Field.path-from-hint')"
            :value="fields.pathFrom"
            @update="set('pathFrom', $event)"
        />
        <SelectInput
            :label="t('Designer.Field.mode')"
            name="mode"
            :options="modes"
            :value="fields.mode"
            @update="set('mode', $event)"
        />
        <NumberInput
            :label="t('Designer.Field.picks')"
            name="picks"
            :min="0"
            :hint="t('Designer.Field.picks-hint')"
            :value="fields.picks"
            @update="set('picks', $event)"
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
import SelectInput from '@/components/designer/fields/SelectInput.vue';
import TextInput from '@/components/designer/fields/TextInput.vue';
import { talentModeSchema } from '@/blocks/talent-picker';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm, useDraftRefs } from './use-block-form';

// The designer form of a `talent-picker` block: the path's core talent plus `picks` more, by `mode`.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
const { binds } = useDraftRefs(props);

const modes = computed(() =>
    talentModeSchema.options.map((value) => ({ value, label: t(`Designer.TalentMode.${value}`) }))
);
</script>
