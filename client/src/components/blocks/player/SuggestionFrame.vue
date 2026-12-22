<template>
    <ReferenceCard :label="t('Create.Suggestion.badge')" class="suggestion-frame w-full" data-suggestion>
        <div class="flex items-center gap-4 max-md:flex-wrap">
            <p v-if="suggestion.text" class="suggestion-frame__text grow min-w-0" data-suggestion-text>
                {{ suggestion.text }}
            </p>
            <div v-else class="grow"></div>
            <div class="flex gap-2 shrink-0">
                <Button :disabled="!canRoll" data-action="randomize" @click="randomize">
                    <i class="fas fa-dice"></i>
                    <span>{{ t('Create.Suggestion.randomize') }}</span>
                </Button>
                <Button
                    v-if="showModalButton"
                    icon
                    :disabled="!canRoll"
                    :title="t('Create.Suggestion.more')"
                    :aria-label="t('Create.Suggestion.more')"
                    data-action="suggestion-modal"
                    @click="modalOpen = true"
                >
                    <i class="fas fa-sliders-h"></i>
                </Button>
            </div>
        </div>
        <SuggestionModal
            v-if="showModalButton"
            :open="modalOpen"
            :suggestion="suggestion"
            :lists="lists"
            :list-labels="listLabels"
            @close="modalOpen = false"
            @use="onUse"
        />
    </ReferenceCard>
</template>

<script setup lang="ts">
import type { Suggestion } from '@/blocks/suggestion';
import Button from '@/components/ui/Button.vue';
import ReferenceCard from '@/components/ui/ReferenceCard.vue';
import { randomSuggestion, usableLists, type SuggestionLists } from '@/utils/suggestion';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import SuggestionModal from './SuggestionModal.vue';
import { useCharacterFields } from './use-field';

// The suggestion under a text input: a gray ribbon (the Text blocks' badge), the designer's prompt, Randomize (one suggestion straight into
// the field) and, unless it would only repeat Randomize (one list, no templates), a dialog to build one by hand.
// The view decides how a suggestion fills its field (`fill`).
const props = defineProps<{ suggestion: Suggestion }>();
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

function randomize() {
    const text = randomSuggestion(props.suggestion, lists.value);
    if (text) emit('fill', text);
}

function onUse(text: string) {
    modalOpen.value = false;
    emit('fill', text);
}
</script>

<style scoped lang="scss">
// The ReferenceCard's fill and border give way to a 10% tint behind the content, no border.
.suggestion-frame {
    position: relative;
    padding: 1rem;
    border: none;
    background: none;

    &::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: inherit;
        background-color: var(--primary);
        opacity: 0.1;
        pointer-events: none;
    }
}

.suggestion-frame__text {
    font-size: 1.4rem;
    font-style: italic;
}
</style>
