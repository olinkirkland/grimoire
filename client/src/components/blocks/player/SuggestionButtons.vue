<template>
    <div class="flex gap-2 shrink-0" data-suggestion-buttons>
        <Button
            :icon="compact"
            :disabled="!canRoll"
            v-tooltip="compact ? randomizeLabel : undefined"
            :aria-label="compact ? randomizeLabel : undefined"
            data-action="randomize"
            @click="randomize"
        >
            <i class="fas fa-dice"></i>
            <span v-if="!compact">{{ t('Create.Suggestion.randomize') }}</span>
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
            <i class="fas fa-sliders-h"></i>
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
import { randomSuggestion, usableLists, type SuggestionLists, type SuggestionSource } from '@/utils/suggestion';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SuggestionModal from './SuggestionModal.vue';
import { useCharacterFields } from './use-field';

// A suggestion's buttons: Randomize (one suggestion straight into the field) and, unless it would only repeat
// Randomize (one list, no templates), a dialog to build one by hand. `compact` makes Randomize icon-only, for the
// buttons beside each entry of an Input Text List; `entry` names that entry (#1, #2, …) in the buttons' labels.
// The view decides what a suggestion fills (`fill`).
const props = defineProps<{ suggestion: SuggestionSource; compact?: boolean; entry?: number }>();
const emit = defineEmits<{ fill: [text: string] }>();
const { t } = useI18n();
const { world } = useCharacterFields();

const modalOpen = ref(false);
const lists = computed((): SuggestionLists => world.value?.lists ?? {});
const listLabels = computed(() =>
    Object.fromEntries(props.suggestion.lists.map((id) => [id, world.value?.lists[id]?.label ?? id]))
);
const canRoll = computed(() => usableLists(props.suggestion, lists.value).length > 0);
const showModalButton = computed(
    () => !(props.suggestion.lists.length === 1 && !(props.suggestion.templates ?? []).length)
);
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
