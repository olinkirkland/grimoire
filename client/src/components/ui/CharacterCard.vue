<template>
    <article class="character-card relative h-full p-6 flex flex-col items-center gap-3" :aria-label="summary.name">
        <!-- The one open control: it covers the whole card, so a click anywhere on it opens. -->
        <button
            class="open absolute inset-0"
            type="button"
            :aria-label="t('HomeDeck.open-named', { name: summary.name })"
            @click="emit('open', summary.id)"
        ></button>
        <h2 class="name">{{ summary.name }}</h2>
        <h5 v-if="summary.badge" class="badge">{{ summary.badge }}</h5>
        <p v-if="summary.wises.length" class="wises">
            <strong>{{ t('HomeDeck.wises') }}</strong> {{ summary.wises.join(' • ') }}
        </p>
        <ul v-if="summary.chips.length" class="chips flex flex-wrap justify-center gap-2">
            <li v-for="chip in summary.chips" :key="chip" class="chip">
                <Badge>{{ chip }}</Badge>
            </li>
        </ul>
    </article>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { CharacterSummary } from '@/utils/character-summary';
import Badge from './Badge.vue';

// Deleting a character lives in the editor's Settings, not on the card.
defineProps<{ summary: CharacterSummary }>();
const emit = defineEmits<{ open: [id: string] }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.character-card {
    min-height: 30rem;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: 5px;
    box-shadow: var(--shadow-sm);
    text-align: center;
    transition:
        box-shadow 0.15s ease-in-out,
        border-color 0.15s ease-in-out;

    &:hover {
        border-color: var(--primary-dark);
        box-shadow: var(--shadow-md);
    }
}

.open {
    z-index: 1;
    padding: 0;
    border: none;
    border-radius: 5px;
    background: none;
    cursor: pointer;

    &:focus {
        outline: none;
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 2px;
    }
}

.badge {
    top: 0;
    margin-right: 0;
}

.name {
    overflow-wrap: anywhere;
}

.wises {
    font-size: 1.3rem;

    strong {
        font-weight: bold;
    }
}
</style>
