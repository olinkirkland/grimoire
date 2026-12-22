<template>
    <div class="flex flex-col gap-5" data-markov-fields>
        <TextInput
            :label="t('Designer.Suggestion.badge')"
            name="suggestion-badge"
            optional
            :value="source.badge"
            @update="set('badge', $event)"
        />
        <TextInput
            :label="t('Designer.Suggestion.instructions')"
            name="suggestion-text"
            optional
            multiline
            :hint="t('Designer.Suggestion.instructions-hint')"
            :value="source.text"
            @update="set('text', $event)"
        />
        <ComboBox
            :label="t('Designer.Suggestion.markov-lists')"
            name="suggestion-lists"
            :hint="t('Designer.Suggestion.markov-lists-hint')"
            :value="lists"
            :options="listOptions"
            :placeholder="t('Designer.Suggestion.lists-placeholder')"
            :remove-label="t('Designer.Suggestion.remove-list')"
            @update="setLists($event)"
        />
        <FieldShell v-if="lists.length" :label="t('Designer.Suggestion.ticked')">
            <div class="flex flex-col">
                <CheckboxInput
                    v-for="id in lists"
                    :key="id"
                    :label="labelOf(id)"
                    :name="`suggestion-ticked-${id}`"
                    :value="ticked.includes(id)"
                    @update="setTicked(id, $event === true)"
                />
            </div>
        </FieldShell>
    </div>
</template>

<script setup lang="ts">
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import ComboBox from '@/components/ui/ComboBox.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord, setField, stringsValue } from '@/utils/block-fields';
import { rawListName, rawLists } from '@/utils/designer-data';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// A Markov Suggestion's fields: its badge, instructions (markup), the Data lists names come from (a ComboBox) and
// which of those start ticked for players. Emits the whole record with one field changed (unknown keys kept);
// `ticked` only ever names chosen lists and is left out when empty.
const props = defineProps<{ value: unknown }>();
const emit = defineEmits<{ update: [source: Record<string, unknown>] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const source = computed(() => blockRecord(props.value));
const lists = computed(() => stringsValue(source.value.lists));
const ticked = computed(() => stringsValue(source.value.ticked));
const listOptions = computed(() =>
    designer.draft
        ? Object.entries(rawLists(designer.draft)).map(([id, list]) => ({ value: id, label: rawListName(id, list) }))
        : []
);

function labelOf(id: string): string {
    return listOptions.value.find((option) => option.value === id)?.label ?? id;
}

function set(key: string, value: unknown) {
    emit('update', setField({ ...source.value, lists: lists.value }, key, value));
}

function withTicked(next: readonly string[], ids: readonly string[]): Record<string, unknown> {
    const kept = next.filter((id) => ids.includes(id));
    return setField({ ...source.value, lists: [...ids] }, 'ticked', kept.length ? kept : undefined);
}

function setLists(value: unknown) {
    emit('update', withTicked(ticked.value, stringsValue(value)));
}

function setTicked(id: string, on: boolean) {
    const others = ticked.value.filter((other) => other !== id);
    emit('update', withTicked(on ? [...others, id] : others, lists.value));
}
</script>
