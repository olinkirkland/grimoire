<template>
    <!-- The whole card is the open button. -->
    <button
        class="character-card w-full h-full p-6 flex items-start gap-5"
        type="button"
        :aria-label="t('HomeDeck.open-named', { name: summary.name })"
        @click="emit('open', summary.id)"
    >
        <span class="character-card__portrait flex-none" data-card-portrait>
            <PortraitImage :src="summary.portrait" alt="" />
        </span>
        <span class="self-stretch min-w-0 grow flex flex-col items-start gap-3">
            <span class="character-card__name" data-card-name>{{ summary.name }}</span>
            <Badge v-if="summary.path" class="character-card__path" data-card-path>{{ summary.path }}</Badge>
            <span class="character-card__world" data-card-world>{{ summary.world }}</span>
            <template v-if="edited">
                <hr class="character-card__rule w-full mt-auto" />
                <span class="character-card__edited" data-card-edited>{{ edited }}</span>
            </template>
        </span>
    </button>
</template>

<script setup lang="ts">
import type { CharacterSummary } from '@/utils/character-summary';
import { useI18n } from 'vue-i18n';
import Badge from './Badge.vue';
import PortraitImage from './PortraitImage.vue';

// One saved character on Home: its portrait (a placeholder icon when it has none), its name, path badge, world and when it was last edited (`edited`, already in
// words; left out when unknown). Deleting a character lives in the editor's Settings, not on the card.
defineProps<{ summary: CharacterSummary; edited?: string | null }>();
const emit = defineEmits<{ open: [id: string] }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.character-card {
    min-height: 17rem;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
    box-shadow: var(--shadow-sm);
    text-align: left;
    cursor: pointer;
    transition:
        box-shadow 0.15s ease-in-out,
        border-color 0.15s ease-in-out;

    &:hover {
        border-color: var(--primary-dark);
        box-shadow: var(--shadow-md);
    }

    &:focus {
        outline: none;
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 2px;
    }
}

.character-card__portrait {
    width: 8rem;
}

.character-card__name {
    font-family: var(--title);
    font-size: 2.2rem;
    font-weight: 700;
    line-height: 1.25;
    color: var(--secondary-dark);
    overflow-wrap: anywhere;
}

.character-card__world {
    font-size: 1.4rem;
    color: var(--surface-dark);
}

.character-card__rule {
    border: none;
    border-top: 1px solid var(--surface-border);
}

.character-card__edited {
    font-size: 1.3rem;
    font-style: italic;
    color: var(--surface-dark);
}
</style>
