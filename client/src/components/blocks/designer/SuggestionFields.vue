<template>
    <FieldShell :label="t('Designer.Suggestion.title')">
        <div class="suggestion-fields flex flex-col gap-8" data-suggestion-fields>
            <CheckboxInput
                :label="t('Designer.Suggestion.enabled')"
                name="suggestion-enabled"
                :value="suggestion.enabled"
                @update="setEnabled($event === true)"
            />
            <template v-if="suggestion.enabled === true">
                <SelectInput
                    v-if="entries"
                    :label="t('Designer.Suggestion.mode')"
                    name="suggestion-mode"
                    :value="mode"
                    :options="modeOptions"
                    :disabled="!entries.fixed && mode === 'same'"
                    :hint="entries.fixed ? undefined : t('Designer.Suggestion.mode-growable')"
                    @update="setMode($event)"
                />
                <SuggestionSourceFields
                    v-if="mode === 'same'"
                    name="suggestion"
                    :text-label="t('Designer.Suggestion.text')"
                    :text-hint="t('Designer.Suggestion.text-hint')"
                    :value="suggestion"
                    @update="emitSuggestion($event)"
                />
                <template v-else-if="entries">
                    <TextInput
                        :label="t('Designer.Suggestion.text')"
                        name="suggestion-text"
                        optional
                        :hint="t('Designer.Suggestion.text-hint-entries')"
                        :value="suggestion.text"
                        @update="emitSuggestion(setField(suggestion, 'text', $event))"
                    />
                    <FieldShell
                        v-for="index in entries.count"
                        :key="index"
                        :label="t('Designer.Suggestion.entry', { n: index })"
                    >
                        <SuggestionSourceFields
                            :name="`suggestion-entry-${index - 1}`"
                            :text-label="t('Designer.Suggestion.entry-text')"
                            :text-hint="t('Designer.Suggestion.entry-text-hint')"
                            :value="entryList[index - 1]"
                            @update="setEntry(index - 1, $event)"
                        />
                    </FieldShell>
                </template>
            </template>
        </div>
    </FieldShell>
</template>

<script setup lang="ts">
import type { SuggestionMode } from '@/blocks/suggestion';
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { blockRecord, listValue, setField, stringsValue } from '@/utils/block-fields';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import SuggestionSourceFields from './SuggestionSourceFields.vue';

// The `suggestion` of an Input Text List's form (an Input Text has TextSuggestionFields): on or off, the players'
// prompt, the lists and templates. It offers the mode: "Same for every entry" or, on a fixed-size list only,
// "Different per entry" with one prompt, lists and templates per entry. Emits the whole suggestion, or undefined
// once it is turned off with nothing else set.
const props = defineProps<{ value: unknown; entries?: { count: number; fixed: boolean } }>();
const emit = defineEmits<{ update: [suggestion: unknown] }>();
const { t } = useI18n();

const suggestion = computed(() => blockRecord(props.value));
const mode = computed((): SuggestionMode => (suggestion.value.mode === 'per-entry' ? 'per-entry' : 'same'));
const modeOptions = computed(() => [
    { value: 'same', label: t('Designer.Suggestion.mode-same') },
    { value: 'per-entry', label: t('Designer.Suggestion.mode-per-entry') }
]);
const entryList = computed(() => listValue(suggestion.value.entries));

function emitSuggestion(next: Record<string, unknown>) {
    emit('update', { enabled: true, lists: [], ...next });
}

/** "same" is the default, so it is stored as no `mode`. Per entry pads `entries` to one per entry. */
function setMode(value: string | undefined) {
    if (value !== 'per-entry') return emitSuggestion(setField(suggestion.value, 'mode', undefined));
    emitSuggestion({ ...suggestion.value, mode: 'per-entry', entries: padded(entryList.value) });
}

/** `entries` with exactly one per entry: missing ones are added empty, extra ones dropped. */
function padded(list: readonly unknown[]): unknown[] {
    const count = props.entries?.count ?? list.length;
    return Array.from({ length: count }, (_, index) => list[index] ?? { lists: [] });
}

function setEntry(index: number, entry: Record<string, unknown>) {
    const list = padded(entryList.value);
    list[index] = entry;
    emitSuggestion({ ...suggestion.value, entries: list });
}

function setEnabled(enabled: boolean) {
    const current = suggestion.value;
    const empty =
        !stringsValue(current.lists).length &&
        !current.text &&
        !stringsValue(current.templates).length &&
        current.entries === undefined;
    if (!enabled && empty) emit('update', undefined);
    else emit('update', { ...current, enabled, lists: stringsValue(current.lists) });
}
</script>
