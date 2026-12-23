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
        <ComboBox
            :label="t('Designer.Suggestion.lists')"
            :name="`${name}-lists`"
            :value="source.lists"
            :options="listOptions"
            :placeholder="t('Designer.Suggestion.lists-placeholder')"
            :remove-label="t('Designer.Suggestion.remove-list')"
            @update="set('lists', $event)"
        />
        <ListEditor
            :label="t('Designer.Suggestion.templates')"
            :name="`${name}-templates`"
            optional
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
import ComboBox from '@/components/ui/ComboBox.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord, setField, stringsValue } from '@/utils/block-fields';
import { rawListName, rawLists } from '@/utils/designer-data';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// What a suggestion draws from: its prompt, the World Data lists the words come from and optional templates
// (`{list-id}` slots). Fields are named `<name>-text`, `<name>-lists`, `<name>-template-N`. Emits the whole
// record with one field changed (unknown keys kept).
const props = defineProps<{ value: unknown; name: string; textLabel: string; textHint?: string }>();
const emit = defineEmits<{ update: [source: Record<string, unknown>] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const source = computed(() => blockRecord(props.value));
const templates = computed(() => stringsValue(source.value.templates));
/** The draft's Data lists, shown by name and stored by id. */
const listOptions = computed(() =>
    designer.draft
        ? Object.entries(rawLists(designer.draft)).map(([id, list]) => ({ value: id, label: rawListName(id, list) }))
        : []
);

function set(key: string, value: unknown) {
    emit('update', setField({ lists: [], ...source.value }, key, value));
}
</script>
