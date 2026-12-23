<template>
    <li class="suggestion-word flex flex-col gap-2 p-3">
        <button
            type="button"
            class="suggestion-word__word px-1"
            :disabled="locked || !word"
            v-tooltip="locked || !word ? '' : t('Create.Suggestion.click-to-reroll')"
            :aria-label="t('Create.Suggestion.reroll', { list: label, word: word ?? '—' })"
            data-action="reroll"
            @click="emit('reroll')"
        >
            <span data-word>{{ word ?? '—' }}</span>
        </button>
        <hr class="suggestion-word__rule w-full" />
        <div class="flex items-center gap-1">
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
            <small class="suggestion-word__list muted min-w-0" data-word-list>{{ label }}</small>
        </div>
    </li>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// One list's box in the Suggestion dialog: its current word, which rolls a new one when clicked, then a line, a small
// lock and the list's name. Every box has the same width, so a long word or name is cut with "…". A locked word, or a
// list with no words, can't be rolled.
const props = defineProps<{ label: string; word?: string; locked: boolean }>();
const emit = defineEmits<{ reroll: []; 'toggle-lock': [] }>();
const { t } = useI18n();

const lockLabel = computed(() =>
    t(props.locked ? 'Create.Suggestion.unlock' : 'Create.Suggestion.lock', { list: props.label })
);
</script>

<style scoped lang="scss">
// Three fit side by side in the dialog.
.suggestion-word {
    width: 13rem;
    background-color: var(--overlay);
    border-radius: var(--radius);
}

.suggestion-word__word,
.suggestion-word__list {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
}

.suggestion-word__word {
    background: none;
    color: var(--primary);
    font-style: italic;
    font-weight: normal;
    text-align: center;

    &:not(:disabled) {
        cursor: pointer;
    }

    &:not(:disabled):hover {
        color: var(--primary-dark);
    }
}

.suggestion-word__rule {
    border-top: 1px solid var(--surface-border);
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
