<template>
    <div class="flex flex-col gap-8">
        <TextInput
            :label="textLabel"
            :name="`${name}-text`"
            optional
            :hint="textHint"
            :value="source.text"
            @update="set('text', $event)"
        />
        <ListsField
            :label="t('Designer.Suggestion.lists')"
            :name="`${name}-lists`"
            :value="source.lists"
            @update="set('lists', $event)"
        />
        <ListEditor
            :label="t('Designer.Suggestion.templates')"
            :name="`${name}-templates`"
            fixed
            :hint="t('Designer.Suggestion.templates-hint')"
            :add-label="t('Designer.Suggestion.add-template')"
            :items="templates"
            :create="() => ''"
            @update="set('templates', $event.length ? $event : undefined)"
        >
            <template #default="{ item, index, set: setTemplate }">
                <TextInput
                    :label="t('Designer.Suggestion.template', { n: index + 1 })"
                    :name="`${name}-template-${index}`"
                    hide-label
                    :value="item"
                    @update="setTemplate($event ?? '')"
                />
            </template>
        </ListEditor>
    </div>
</template>

<script setup lang="ts">
import ListEditor from '@/components/ui/ListEditor.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { blockRecord, setField, stringsValue } from '@/utils/block-fields';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import ListsField from './ListsField.vue';

// What a suggestion draws from: its prompt, the World Data lists the words come from and optional templates
// (`{list-id}` slots). Fields are named `<name>-text`, `<name>-lists`, `<name>-template-N`. Emits the whole
// record with one field changed (unknown keys kept).
const props = defineProps<{ value: unknown; name: string; textLabel: string; textHint?: string }>();
const emit = defineEmits<{ update: [source: Record<string, unknown>] }>();
const { t } = useI18n();

const source = computed(() => blockRecord(props.value));
const templates = computed(() => stringsValue(source.value.templates));

function set(key: string, value: unknown) {
    emit('update', setField({ lists: [], ...source.value }, key, value));
}
</script>
