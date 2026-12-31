<template>
    <div class="flex flex-col gap-8" data-designer-form="text">
        <TextInput
            :label="t('Designer.Field.body')"
            name="body"
            multiline
            markdown
            :variables="variables"
            :value="fields.body"
            @update="set('body', $event)"
        />
        <div class="flex flex-col gap-3">
            <TextInput
                :label="t('Designer.Field.badge')"
                name="badge"
                optional
                :value="fields.badge"
                @update="setBadge"
            />
            <SelectInput
                :label="t('Designer.Field.badge-color')"
                name="badgeColor"
                :optional="!hasBadge"
                :disabled="!hasBadge"
                :options="colors"
                :value="hasBadge ? (fields.badgeColor ?? 'surface') : ''"
                @update="set('badgeColor', $event)"
            />
        </div>
    </div>
</template>

<script setup lang="ts">
import { BADGE_COLORS } from '@/blocks/text';
import SelectInput from '@/components/ui/SelectInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { draftVariables, setField, textValue } from '@/utils/block-fields';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useBlockForm } from './use-block-form';

// The designer form of a `text` block: its text, an optional badge (free text, empty for none) and the badge's
// color family (none chosen means `surface`).
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);
const designer = useDesignerStore();
const variables = computed(() => draftVariables(designer.draft));

// The color only applies to a badge: without badge text the select is disabled and shows (none), and emptying the
// badge drops the stored color. With badge text there is no (none); a missing color shows as `surface`.
const hasBadge = computed(() => textValue(fields.value.badge).trim() !== '');

function setBadge(value: string | undefined) {
    const next = setField(props.block, 'badge', value);
    emit('update', (value ?? '').trim() === '' ? setField(next, 'badgeColor', undefined) : next);
}

const colors = computed(() => BADGE_COLORS.map((value) => ({ value, label: t(`Designer.BadgeColor.${value}`) })));
</script>
