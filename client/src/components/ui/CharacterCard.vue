<template>
    <article class="character-card h-full p-6 flex flex-col items-center gap-3" :aria-label="summary.name">
        <h5 class="badge">{{ summary.badge }}</h5>
        <div class="emblem my-2 flex items-center justify-center" aria-hidden="true">
            <span>{{ emblem }}</span>
        </div>
        <h2 class="name">{{ summary.name }}</h2>
        <p v-if="summary.subtitle" class="subtitle">{{ summary.subtitle }}</p>
        <p v-if="summary.wises.length" class="wises">
            <strong>{{ t('HomeDeck.wises') }}</strong> {{ summary.wises.join(' • ') }}
        </p>
        <ul v-if="summary.chips.length" class="chips flex flex-wrap justify-center gap-2">
            <li v-for="chip in summary.chips" :key="chip" class="chip px-3 py-1">{{ chip }}</li>
        </ul>
        <div class="w-full mt-auto pt-3">
            <Button full-width @click="emit('open', summary.id)">
                <span>{{ t('HomeDeck.open-sheet') }}</span>
                <i class="fas fa-arrow-right"></i>
            </Button>
        </div>
    </article>
</template>

<script lang="ts">
/** What a deck card shows about one saved character. The page builds it from the character and its world. */
export interface CharacterSummary {
    id: string;
    /** Path badge, e.g. "II • The Wizard". */
    badge: string;
    name: string;
    /** "heritage • path" line. */
    subtitle: string;
    wises: string[];
    /** Trait chips. */
    chips: string[];
    /** Short glyph for the emblem frame; defaults to the name's first letter. */
    emblem?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import Button from './Button.vue';

const props = defineProps<{ summary: CharacterSummary }>();
const emit = defineEmits<{ open: [id: string] }>();
const { t } = useI18n();

const emblem = computed(() => props.summary.emblem || props.summary.name.trim().charAt(0).toUpperCase() || '?');
</script>

<style scoped lang="scss">
.character-card {
    min-height: 34rem;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: 5px;
    box-shadow: var(--shadow-sm);
    text-align: center;
}

.badge {
    top: 0;
    margin-right: 0;
}

.emblem {
    width: 9rem;
    height: 9rem;
    border: 2px solid var(--primary-alt);
    outline: 1px solid var(--surface-border);
    outline-offset: 3px;
    border-radius: 3px;
    background-color: var(--primary-light);

    span {
        font-family: var(--display);
        font-size: 5.6rem;
        color: var(--primary-alt);
    }
}

.name {
    font-family: var(--display);
    font-size: 2.6rem;
    color: var(--primary-alt);
    overflow-wrap: anywhere;
}

.subtitle {
    opacity: 0.75;
}

.wises {
    font-size: 1.3rem;

    strong {
        font-weight: bold;
    }
}

.chip {
    font-size: 1.2rem;
    border: 1px solid var(--surface-border);
    border-radius: 3px;
    background-color: var(--primary-light);
}
</style>
