<template>
    <FieldShell :label="t('Designer.Suggestion.title')">
        <div class="suggestion-fields flex flex-col gap-5" data-suggestion-fields>
            <CheckboxInput
                :label="t('Designer.Suggestion.enabled')"
                name="suggestion-enabled"
                :value="suggestion.enabled"
                @update="setEnabled($event === true)"
            />
            <template v-if="suggestion.enabled === true">
                <TextInput
                    :label="t('Designer.Suggestion.text')"
                    name="suggestion-text"
                    optional
                    :value="suggestion.text"
                    @update="set('text', $event)"
                />
                <TagPicker
                    :label="t('Designer.Suggestion.lists')"
                    name="suggestion-lists"
                    :value="suggestion.lists"
                    :suggestions="listIds"
                    :placeholder="t('Designer.Suggestion.lists-placeholder')"
                    :remove-label="t('Designer.Suggestion.remove-list')"
                    @update="set('lists', $event)"
                />
                <ListEditor
                    :label="t('Designer.Suggestion.templates')"
                    name="suggestion-templates"
                    optional
                    :hint="t('Designer.Suggestion.templates-hint')"
                    :add-label="t('Designer.Suggestion.add-template')"
                    :items="templates"
                    :create="() => ''"
                    @update="set('templates', $event.length ? $event : undefined)"
                >
                    <template #default="{ item, index, set: setTemplate }">
                        <TextInput
                            :label="t('Designer.Suggestion.template', { n: index + 1 })"
                            :name="`suggestion-template-${index}`"
                            :value="item"
                            @update="setTemplate($event ?? '')"
                        />
                    </template>
                </ListEditor>
            </template>
        </div>
    </FieldShell>
</template>

<script setup lang="ts">
import CheckboxInput from '@/components/ui/CheckboxInput.vue';
import FieldShell from '@/components/ui/FieldShell.vue';
import ListEditor from '@/components/ui/ListEditor.vue';
import TagPicker from '@/components/ui/TagPicker.vue';
import TextInput from '@/components/ui/TextInput.vue';
import { useDesignerStore } from '@/store/designer-store';
import { blockRecord, draftRefs, setField, stringsValue } from '@/utils/block-fields';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// The `suggestion` of a text block's form: on or off, the players' prompt, the World Data lists the words come
// from and optional templates (`{list-id}` slots). Emits the whole suggestion, or undefined once it is turned off
// with nothing else set.
const props = defineProps<{ value: unknown }>();
const emit = defineEmits<{ update: [suggestion: unknown] }>();
const { t } = useI18n();
const designer = useDesignerStore();

const suggestion = computed(() => blockRecord(props.value));
const templates = computed(() => stringsValue(suggestion.value.templates));
const listIds = computed(() => draftRefs(designer.draft).lists);

function set(key: string, value: unknown) {
    emit('update', setField({ enabled: true, lists: [], ...suggestion.value }, key, value));
}

function setEnabled(enabled: boolean) {
    const current = suggestion.value;
    const empty = !stringsValue(current.lists).length && !current.text && !templates.value.length;
    if (!enabled && empty) emit('update', undefined);
    else emit('update', { ...current, enabled, lists: stringsValue(current.lists) });
}
</script>
