<template>
    <Modal
        :open="open"
        :title="t('Create.Suggestion.title')"
        class="suggestion-modal"
        data-suggestion-modal
        @close="emit('close')"
    >
        <p v-if="prompt" class="suggestion-modal__fill secondary" data-suggestion-prompt>{{ prompt }}</p>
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
        <template v-if="templates.length > 1">
            <SelectInput
                class="suggestion-modal__fill"
                :label="t('Create.Suggestion.template')"
                name="suggestion-template"
                :value="String(templateIndex)"
                :options="templateOptions"
                @update="onTemplate($event)"
            />
            <FlowArrow />
        </template>
        <div class="suggestion-modal__fill flex flex-col">
            <div class="suggestion-modal__result flex justify-center p-4">
                <Button
                    class="suggestion-modal__roll max-w-full"
                    :disabled="!canRollAll"
                    v-tooltip="canRollAll ? t('Create.Suggestion.click-to-reroll') : ''"
                    :aria-label="t('Create.Suggestion.reroll-all', { result: preview })"
                    data-action="roll-all"
                    @click="rollAll"
                >
                    <span class="suggestion-modal__preview min-w-0 py-1" data-preview>{{ preview }}</span>
                </Button>
            </div>
            <HintPanel data-suggestion-hint>{{ t('Create.Suggestion.hint') }}</HintPanel>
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
import HintPanel from '@/components/ui/HintPanel.vue';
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
import FlowArrow from './FlowArrow.vue';
import SuggestionWord from './SuggestionWord.vue';

// Building a suggestion by hand, top to bottom with arrows between: the designer's prompt, one box per list the
// template uses (its current word, which rolls a new one, and a lock), the template (with 2+), the result, which rolls
// every unlocked word when clicked, and a hint. "Use" hands the result to the field.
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

/** Whether a click on the result would change anything: some list has words and isn't locked. */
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
// As wide as the row of word boxes, up to the window's width; only then do they wrap. The dialog is teleported, so its
// width is set from outside the scope.
:global(.modal.suggestion-modal[role='dialog']) {
    width: fit-content;
    min-width: min(100%, 32rem);
    max-width: 100%;
}

.suggestion-modal__words {
    list-style: none;
}

.suggestion-modal__result {
    background-color: var(--overlay);
    border-radius: var(--radius);
}

// A long result wraps, so the button grows with it.
.suggestion-modal__roll :deep(.btn__content) {
    height: auto;
    min-height: var(--control-height);
}

.suggestion-modal__preview {
    font-style: italic;
    text-align: center;
    overflow-wrap: anywhere;
}

// These take the width the word boxes give the dialog and wrap inside it, instead of making it wider.
.suggestion-modal__fill {
    width: 0;
    min-width: 100%;
}
</style>
