<template>
    <Modal :open="open" :title="t('Create.Suggestion.title')" data-suggestion-modal @close="emit('close')">
        <SelectInput
            v-if="templates.length > 1"
            :label="t('Create.Suggestion.template')"
            name="suggestion-template"
            :value="String(templateIndex)"
            :options="templateOptions"
            @update="onTemplate($event)"
        />
        <ul class="suggestion-modal__rows flex flex-col gap-2">
            <li v-for="id in rows" :key="id" class="suggestion-modal__row flex flex-col gap-2 p-3" :data-row="id">
                <div class="flex items-center gap-3">
                    <div class="flex flex-col grow min-w-0">
                        <small class="suggestion-modal__list">{{ listLabel(id) }}</small>
                        <span class="suggestion-modal__word" data-word>{{ words[id] ?? '—' }}</span>
                    </div>
                    <Button
                        icon
                        :disabled="locked.has(id)"
                        v-tooltip="t('Create.Suggestion.reroll', { list: listLabel(id) })"
                        :aria-label="t('Create.Suggestion.reroll', { list: listLabel(id) })"
                        data-action="reroll"
                        @click="reroll(id)"
                    >
                        <i class="fas fa-dice"></i>
                    </Button>
                    <Button
                        icon
                        :pressed="locked.has(id)"
                        v-tooltip="lockLabel(id)"
                        :aria-label="lockLabel(id)"
                        :aria-pressed="locked.has(id)"
                        data-action="lock"
                        @click="toggleLock(id)"
                    >
                        <i class="fas" :class="locked.has(id) ? 'fa-lock' : 'fa-lock-open'"></i>
                    </Button>
                </div>
                <details class="suggestion-modal__words">
                    <summary>{{ t('Create.Suggestion.words', { list: listLabel(id) }) }}</summary>
                    <p class="pt-2">{{ itemsOf(id).join(', ') }}</p>
                </details>
            </li>
        </ul>
        <div class="suggestion-modal__preview flex flex-col gap-1 p-3">
            <small>{{ t('Create.Suggestion.preview') }}</small>
            <strong data-preview>{{ preview }}</strong>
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
import { itemLabel } from '@/schema/list';
import {
    composeSuggestion,
    randomWord,
    rollWords,
    rowLists,
    type SuggestionLists,
    type SuggestionSource,
    type SuggestionWords
} from '@/utils/suggestion';
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

// Building a suggestion by hand: a template (with 2+), one row per list it uses with that list's current word,
// re-roll and lock, the result as it stands and "Use", which hands it to the field. Each row can show the
// list's words.
const props = defineProps<{
    open: boolean;
    suggestion: SuggestionSource;
    lists: SuggestionLists;
    listLabels: Readonly<Record<string, string>>;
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

/** Rolls every unlocked row's word. */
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

function lockLabel(id: string): string {
    const key = locked.value.has(id) ? 'Create.Suggestion.unlock' : 'Create.Suggestion.lock';
    return t(key, { list: listLabel(id) });
}

function itemsOf(id: string): string[] {
    return (props.lists[id]?.items ?? []).map(itemLabel);
}
</script>

<style scoped lang="scss">
.suggestion-modal__rows {
    list-style: none;
}

.suggestion-modal__row,
.suggestion-modal__preview {
    background-color: var(--overlay);
    border-radius: var(--radius);
}

.suggestion-modal__list,
.suggestion-modal__preview small {
    font-size: 1rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.suggestion-modal__word {
    font-size: 1.6rem;
}

.suggestion-modal__words {
    font-size: 1.2rem;
    color: var(--surface-dark);

    summary {
        cursor: pointer;
    }
}

.suggestion-modal__preview strong {
    font-size: 1.8rem;
    color: var(--ink);
}
</style>
