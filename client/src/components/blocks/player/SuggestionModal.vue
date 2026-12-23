<template>
    <Modal :open="open" :title="t('Create.Suggestion.title')" data-suggestion-modal @close="emit('close')">
        <p v-if="prompt" class="secondary" data-suggestion-prompt>{{ prompt }}</p>
        <ul class="suggestion-modal__words flex flex-wrap justify-center gap-3">
            <SuggestionWord
                v-for="id in rows"
                :key="id"
                :label="listLabel(id)"
                :word="words[id]"
                :locked="locked.has(id)"
                :data-row="id"
                @reroll="reroll(id)"
                @toggle-lock="toggleLock(id)"
            />
        </ul>
        <SelectInput
            v-if="templates.length > 1"
            :label="t('Create.Suggestion.template')"
            name="suggestion-template"
            :value="String(templateIndex)"
            :options="templateOptions"
            @update="onTemplate($event)"
        />
        <div class="flex items-center justify-center gap-4 mt-3">
            <p class="suggestion-modal__preview min-w-0" data-preview>{{ preview }}</p>
            <Button
                icon
                :disabled="!canRollAll"
                v-tooltip="t('Create.Suggestion.roll-all')"
                :aria-label="t('Create.Suggestion.roll-all')"
                data-action="roll-all"
                @click="rollAll"
            >
                <i class="fas fa-dice"></i>
            </Button>
        </div>
        <template #actions>
            <Button @click="emit('close')">{{ t('Create.Suggestion.cancel') }}</Button>
            <Button primary :disabled="!preview" data-action="use-suggestion" @click="emit('use', preview)">
                {{ t('Create.Suggestion.use') }}
            </Button>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import Modal from '@/components/ui/Modal.vue';
import SelectInput from '@/components/ui/SelectInput.vue';
import {
    composeSuggestion,
    randomWord,
    rollWords,
    rowLists,
    type SuggestionLists,
    type SuggestionSource,
    type SuggestionWords
} from '@/utils/character/suggestion';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import SuggestionWord from './SuggestionWord.vue';

// Building a suggestion by hand: the designer's prompt, one box per list the template uses (its current word, which
// rolls a new one, and a lock), the template (with 2+), the result as it stands with Roll All, and "Use", which hands
// the result to the field.
const props = defineProps<{
    open: boolean;
    suggestion: SuggestionSource;
    lists: SuggestionLists;
    listLabels: Readonly<Record<string, string>>;
    prompt?: string;
}>();
const emit = defineEmits<{ close: []; use: [text: string] }>();
const { t } = useI18n();

const templates = computed(() => props.suggestion.templates ?? []);
const templateIndex = ref(0);
const template = computed(() => templates.value[templateIndex.value]);
const templateOptions = computed(() => templates.value.map((label, index) => ({ value: String(index), label })));
const rows = computed(() => rowLists(props.suggestion, template.value));
const words = ref<SuggestionWords>({});
const locked = ref(new Set<string>());
const preview = computed(() => composeSuggestion(props.suggestion, template.value, words.value));

/** Whether Roll All would change anything: some list has words and isn't locked. */
const canRollAll = computed(() => rows.value.some((id) => words.value[id] !== undefined && !locked.value.has(id)));

/** Rolls every unlocked list's word. */
function rollAll() {
    words.value = { ...words.value, ...rollWords(rows.value, props.lists, words.value, locked.value) };
}

watch(
    () => props.open,
    (open) => {
        if (!open) return;
        templateIndex.value = 0;
        locked.value = new Set();
        words.value = {};
        rollAll();
    },
    { immediate: true }
);

/** A new template keeps the words already rolled and rolls the lists it adds. */
function onTemplate(value: string | undefined) {
    templateIndex.value = Number(value ?? 0);
    const kept = new Set(Object.keys(words.value));
    words.value = { ...words.value, ...rollWords(rows.value, props.lists, words.value, kept) };
}

function reroll(id: string) {
    const word = randomWord(id, props.lists);
    if (word !== undefined) words.value = { ...words.value, [id]: word };
}

function toggleLock(id: string) {
    const next = new Set(locked.value);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    locked.value = next;
}

function listLabel(id: string): string {
    return props.listLabels[id] ?? id;
}
</script>

<style scoped lang="scss">
.suggestion-modal__words {
    list-style: none;
}

.suggestion-modal__preview {
    font-style: italic;
    text-align: center;
    color: var(--primary-dark);
    overflow-wrap: anywhere;
}
</style>
