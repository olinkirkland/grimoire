<template>
    <article class="character-card relative h-full p-6 flex flex-col items-center gap-3" :aria-label="summary.name">
        <button
            v-if="!confirming"
            class="trash absolute top-2 right-2 p-2"
            :title="t('HomeDeck.delete')"
            :aria-label="t('HomeDeck.delete-named', { name: summary.name })"
            @click="confirming = true"
        >
            <i class="fas fa-trash-alt"></i>
        </button>
        <h5 v-if="summary.badge" class="badge">{{ summary.badge }}</h5>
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
        <div v-if="confirming" class="confirm w-full mt-auto pt-3 flex flex-col gap-3" role="group">
            <p>{{ t('HomeDeck.confirm-delete', { name: summary.name }) }}</p>
            <div class="flex gap-3">
                <Button class="flex-1" full-width @click="confirming = false">
                    <span>{{ t('HomeDeck.cancel') }}</span>
                </Button>
                <Button class="flex-1" full-width danger @click="confirmDelete">
                    <i class="fas fa-trash-alt"></i>
                    <span>{{ t('HomeDeck.delete') }}</span>
                </Button>
            </div>
        </div>
        <div v-else class="w-full mt-auto pt-3">
            <Button full-width @click="emit('open', summary.id)">
                <span>{{ t('HomeDeck.open') }}</span>
                <i class="fas fa-arrow-right"></i>
            </Button>
        </div>
    </article>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { CharacterSummary } from '@/utils/character-summary';
import { computed, ref } from 'vue';
import Button from './Button.vue';

const props = defineProps<{ summary: CharacterSummary }>();
const emit = defineEmits<{ open: [id: string]; delete: [id: string] }>();

/** Deleting can't be undone, so the trash button first asks. */
const confirming = ref(false);

function confirmDelete() {
    confirming.value = false;
    emit('delete', props.summary.id);
}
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

.trash {
    background: none;
    border: none;
    cursor: pointer;
    opacity: 0.4;

    &:hover,
    &:focus-visible {
        opacity: 1;
    }

    i {
        color: var(--danger);
    }
}

.confirm p {
    font-size: 1.3rem;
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
