<template>
    <div class="flex gap-2 shrink-0" data-suggestion-buttons>
        <Button
            v-if="only !== 'dialog'"
            icon
            :disabled="!canRoll"
            v-tooltip="randomizeLabel"
            :aria-label="randomizeLabel"
            data-action="randomize"
            @click="randomize"
        >
            <i class="fas fa-random"></i>
        </Button>
        <Button
            v-if="showModalButton"
            icon
            :disabled="!canRoll"
            v-tooltip="moreLabel"
            :aria-label="moreLabel"
            data-action="suggestion-modal"
            @click="modalOpen = true"
        >
            <i class="fas fa-external-link-square-alt"></i>
        </Button>
        <SuggestionModal
            v-if="showModalButton"
            :open="modalOpen"
            :suggestion="suggestion"
            :lists="lists"
            :list-labels="listLabels"
            @close="modalOpen = false"
            @use="onUse"
        />
    </div>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import {
    hasSuggestionDialog,
    randomSuggestion,
    usableLists,
    type SuggestionLists,
    type SuggestionSource
} from '@/utils/suggestion';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SuggestionModal from './SuggestionModal.vue';
import { useCharacterFields } from './use-field';

// A suggestion's icon buttons: Randomize (one suggestion straight into the field) and, unless it would only repeat
// Randomize (one list, no templates), a dialog to build one by hand. An Input Text List shows both in each entry's
// input, with `entry` (#1, #2, …) in their labels; an Input Text shows `only` one in its input and one in the frame.
// The view decides what a suggestion fills (`fill`).
const props = defineProps<{ suggestion: SuggestionSource; only?: 'randomize' | 'dialog'; entry?: number }>();
const emit = defineEmits<{ fill: [text: string] }>();
const { t } = useI18n();
const { world } = useCharacterFields();

const modalOpen = ref(false);
const lists = computed((): SuggestionLists => world.value?.lists ?? {});
const listLabels = computed(() =>
    Object.fromEntries(props.suggestion.lists.map((id) => [id, world.value?.lists[id]?.label ?? id]))
);
const canRoll = computed(() => usableLists(props.suggestion, lists.value).length > 0);
const showModalButton = computed(() => props.only !== 'randomize' && hasSuggestionDialog(props.suggestion));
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
