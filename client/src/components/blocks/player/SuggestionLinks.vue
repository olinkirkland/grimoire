<template>
    <div class="flex flex-wrap gap-x-4 gap-y-1" data-suggestion-links>
        <TextLink :disabled="!canRoll" :aria-label="randomizeLabel" data-action="randomize" @click="randomize">
            {{ t('Create.Suggestion.randomize') }}
        </TextLink>
        <TextLink
            v-if="hasDialog"
            :disabled="!canRoll"
            :aria-label="moreLabel"
            data-action="suggestion-modal"
            @click="modalOpen = true"
        >
            {{ t('Create.Suggestion.more') }}
        </TextLink>
        <SuggestionModal
            v-if="hasDialog"
            :open="modalOpen"
            :suggestion="suggestion"
            :lists="lists"
            :list-labels="listLabels"
            :prompt="prompt"
            @close="modalOpen = false"
            @use="onUse"
        />
    </div>
</template>

<script setup lang="ts">
import TextLink from '@/components/ui/TextLink.vue';
import {
    hasSuggestionDialog,
    randomSuggestion,
    usableLists,
    type SuggestionLists,
    type SuggestionSource
} from '@/utils/character/suggestion';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SuggestionModal from './SuggestionModal.vue';
import { useCharacterFields } from './use-field';

// A suggestion's text links: Randomize (one suggestion straight into the field) and, unless it would only repeat
// Randomize (one list, no templates), a dialog to build one by hand, which opens with the designer's `prompt`. They sit
// below the input; a Text Input List shows them below each entry's, with `entry` (#1, #2, …) in their labels.
// The view decides what a suggestion fills (`fill`).
const props = defineProps<{ suggestion: SuggestionSource; prompt?: string; entry?: number }>();
const emit = defineEmits<{ fill: [text: string] }>();
const { t } = useI18n();
const { world } = useCharacterFields();

const modalOpen = ref(false);
const lists = computed((): SuggestionLists => world.value?.lists ?? {});
const listLabels = computed(() =>
    Object.fromEntries(props.suggestion.lists.map((id) => [id, world.value?.lists[id]?.label ?? id]))
);
const canRoll = computed(() => usableLists(props.suggestion, lists.value).length > 0);
const hasDialog = computed(() => hasSuggestionDialog(props.suggestion));
const randomizeLabel = computed(() =>
    props.entry === undefined
        ? t('Create.Suggestion.randomize')
        : t('Create.Suggestion.randomize-entry', { n: props.entry })
);
const moreLabel = computed(() =>
    props.entry === undefined ? t('Create.Suggestion.more') : t('Create.Suggestion.more-entry', { n: props.entry })
);

function randomize() {
    const text = randomSuggestion(props.suggestion, lists.value);
    if (text) emit('fill', text);
}

function onUse(text: string) {
    modalOpen.value = false;
    emit('fill', text);
}
</script>
