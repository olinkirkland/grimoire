<template>
    <div class="flex flex-col gap-8" data-designer-form="text-list">
        <NumberInput
            :label="t('Designer.Field.count')"
            name="count"
            :min="1"
            :value="fields.count"
            @update="setCount($event)"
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
            :min="1"
            :hint="t('Designer.Field.max-hint')"
            :value="fields.max"
            @update="set('max', $event)"
        />
        <StringListInput
            :label="t('Designer.Field.placeholders')"
            name="placeholders"
            :value="fields.placeholders"
            @update="set('placeholders', $event.length ? $event : undefined)"
        />
        <SuggestionFields :value="fields.suggestion" :entries="entries" @update="set('suggestion', $event)" />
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
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import NumberInput from '@/components/ui/NumberInput.vue';
import StringListInput from '@/components/ui/StringListInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { blockRecord, listValue, numberValue, setField } from '@/utils/block-fields';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import RequiredField from './RequiredField.vue';
import SuggestionFields from './SuggestionFields.vue';
import { useBlockForm } from './use-block-form';

// The designer form of a `text-list` block: `count` inputs, optionally growable up to `max`. Its suggestion may
// differ per entry only while the list is fixed-size; a new count keeps one per-entry suggestion per entry.
const props = defineProps<{ block: unknown }>();
const emit = defineEmits<{ update: [block: unknown] }>();
const { t } = useI18n();
const { fields, set } = useBlockForm(props, emit);

const entries = computed(() => ({
    count: numberValue(fields.value.count) ?? 1,
    fixed: fields.value.growable !== true
}));

function setCount(count: unknown) {
    const suggestion = blockRecord(fields.value.suggestion);
    const size = numberValue(count);
    if (suggestion.mode !== 'per-entry' || size === null || size < 1) return set('count', count);
    const list = listValue(suggestion.entries);
    const resized = Array.from({ length: size }, (_, index) => list[index] ?? { lists: [] });
    emit('update', { ...setField(props.block, 'count', count), suggestion: { ...suggestion, entries: resized } });
}
</script>
