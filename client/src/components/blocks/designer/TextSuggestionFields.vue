<template>
    <FieldShell :label="t('Designer.Suggestion.title')">
        <div class="flex flex-col gap-8" data-suggestion-fields>
            <SelectInput
                :label="t('Designer.Suggestion.type')"
                name="suggestion-type"
                :value="type"
                :options="typeOptions"
                @update="setType($event)"
            />
            <SuggestionSourceFields
                v-if="type === 'list'"
                name="suggestion"
                :text-label="t('Designer.Suggestion.text')"
                :text-hint="t('Designer.Suggestion.text-hint')"
                :value="suggestion"
                @update="emit('update', { ...$event, type: 'list' })"
            />
            <MarkovSuggestionFields
                v-else-if="type === 'markov'"
                :value="suggestion"
                @update="emit('update', { ...$event, type: 'markov' })"
            />
        </div>
    </FieldShell>
</template>

<script setup lang="ts">
import { SUGGESTION_TYPES, type SuggestionType } from '@/blocks/suggestion';
import FieldShell from '@/components/ui/FieldShell.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import { blockRecord } from '@/utils/block-fields';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import MarkovSuggestionFields from './MarkovSuggestionFields.vue';
import SuggestionSourceFields from './SuggestionSourceFields.vue';

// The `suggestion` of an Input Text's form: a type ((None), List Suggestion or Markov Suggestion), then that type's
// fields. Choosing a type starts it fresh (a Markov Suggestion with the default badge and instructions); (None)
// emits undefined, removing the suggestion.
const props = defineProps<{ value: unknown }>();
const emit = defineEmits<{ update: [suggestion: unknown] }>();
const { t } = useI18n();

const NONE = 'none';
const suggestion = computed(() => blockRecord(props.value));
const type = computed((): SuggestionType | typeof NONE => {
    const current = suggestion.value.type;
    return SUGGESTION_TYPES.find((known) => known === current) ?? NONE;
});
const typeOptions = computed(() => [
    { value: NONE, label: t('Designer.Suggestion.type-none') },
    { value: 'list', label: t('Designer.Suggestion.type-list') },
    { value: 'markov', label: t('Designer.Suggestion.type-markov') }
]);

function setType(next: string | undefined) {
    if (next === type.value) return;
    if (next === 'list') emit('update', { type: 'list', lists: [] });
    else if (next === 'markov')
        emit('update', {
            type: 'markov',
            badge: t('Create.Suggestion.markov.badge'),
            text: t('Create.Suggestion.markov.text'),
            lists: []
        });
    else emit('update', undefined);
}
</script>
