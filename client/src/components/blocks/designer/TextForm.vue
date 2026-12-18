<template>
    <div class="flex flex-col gap-5" data-designer-form="text">
        <TextInput
            :label="t('Designer.Field.body')"
            name="body"
            multiline
            :hint="t('Designer.Field.markup-hint')"
            :value="fields.body"
            @update="set('body', $event)"
        />
        <TextInput
            :label="t('Designer.Field.badge')"
            name="badge"
            optional
            :hint="t('Designer.Field.badge-hint')"
            :value="fields.badge"
            @update="set('badge', $event)"
        />
        <SelectInput
            :label="t('Designer.Field.badge-color')"
            name="badgeColor"
            optional
            :options="colors"
            :value="fields.badgeColor"
            @update="set('badgeColor', $event)"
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
import { BADGE_COLORS } from '@/blocks/text';
import SelectInput from '@/components/ui/SelectInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of a `text` block: its text, an optional badge (free text, empty for none) and the badge's
// colour family (none chosen means `surface`).
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);

const colors = computed(() => BADGE_COLORS.map((value) => ({ value, label: t(`Designer.BadgeColor.${value}`) })));
</script>
