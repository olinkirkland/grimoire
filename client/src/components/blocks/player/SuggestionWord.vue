<template>
    <li class="suggestion-word flex flex-col items-center gap-2">
        <div class="suggestion-word__card flex items-center gap-1 w-full p-2">
            <Button
                type="button"
                class="suggestion-word__word min-w-0"
                :disabled="locked || !word"
                v-tooltip="locked || !word ? '' : t('Create.Suggestion.click-to-reroll')"
                :aria-label="t('Create.Suggestion.reroll', { list: label, word: word ?? '—' })"
                data-action="reroll"
                @click="emit('reroll')"
            >
                <span class="suggestion-word__text min-w-0" data-word>{{ word ?? '—' }}</span>
            </Button>
            <button
                type="button"
                class="suggestion-word__lock flex items-center justify-center shrink-0"
                v-tooltip="lockLabel"
                :aria-label="lockLabel"
                :aria-pressed="locked"
                data-action="lock"
                @click="emit('toggle-lock')"
            >
                <small :class="{ muted: !locked }">
                    <i class="fas" :class="locked ? 'fa-lock' : 'fa-lock-open'"></i>
                </small>
            </button>
        </div>
        <small class="suggestion-word__list muted w-full" data-word-list>{{ label }}</small>
        <FlowArrow />
    </li>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import FlowArrow from './FlowArrow.vue';
import Button from '@/components/ui/Button.vue';

// One list's box in the Suggestion dialog: a card with its current word, which rolls a new one when clicked, and a
// small lock; below it the list's name and an arrow to what the word goes into. Every box has the same width, so a
// long word or name is cut with "…". A locked word, or a list with no words, can't be rolled.
const props = defineProps<{ label: string; word?: string; locked: boolean }>();
const emit = defineEmits<{ reroll: []; 'toggle-lock': [] }>();
const { t } = useI18n();

const lockLabel = computed(() =>
    t(props.locked ? 'Create.Suggestion.unlock' : 'Create.Suggestion.lock', { list: props.label })
);
</script>

<style scoped lang="scss">
// The dialog is as wide as these side by side.
.suggestion-word {
    width: 20rem;
}

.suggestion-word__card {
    background-color: var(--overlay);
    border-radius: var(--radius);
}

.suggestion-word__text,
.suggestion-word__list {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    text-align: center;
}

.suggestion-word__word {
    flex: 1 1 0; // the same width whatever the word, next to the lock
    font-style: italic;
    font-weight: normal;

    :deep(.btn__content) {
        justify-content: center;
    }
}

.suggestion-word__lock {
    width: 2rem;
    height: 2rem;
    background: none;
    border-radius: var(--radius);
    cursor: pointer;

    &:hover {
        color: var(--primary-dark);
    }
}
</style>
