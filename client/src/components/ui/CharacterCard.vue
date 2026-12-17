<template>
    <article
        class="character-card relative h-full p-6 flex flex-col items-center gap-3"
        :class="{ 'character-card--confirming': confirming }"
        :aria-label="summary.name"
    >
        <!-- The one open control: it covers the whole card, so a click anywhere on it opens. -->
        <button
            v-if="!confirming"
            class="open absolute inset-0"
            type="button"
            :aria-label="t('HomeDeck.open-named', { name: summary.name })"
            @click="emit('open', summary.id)"
        ></button>
        <span class="monogram my-2" aria-hidden="true">{{ emblem }}</span>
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
        <!-- Delete sits beside the open button, not inside it, and above it. -->
        <button
            v-if="!confirming"
            class="trash absolute top-2 right-2 z-10 p-2"
            type="button"
            :title="t('HomeDeck.delete')"
            :aria-label="t('HomeDeck.delete-named', { name: summary.name })"
            @click="confirming = true"
        >
            <i class="fas fa-trash-alt"></i>
        </button>
        <div v-else class="confirm relative z-10 w-full mt-auto pt-3 flex flex-col gap-3" role="group">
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
    </article>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { CharacterSummary } from '@/utils/character-summary';
import { computed, ref } from 'vue';
import Badge from './Badge.vue';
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
    min-height: 30rem;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: 5px;
    box-shadow: var(--shadow-sm);
    text-align: center;
    transition:
        box-shadow 0.15s ease-in-out,
        border-color 0.15s ease-in-out;

    &:hover:not(.character-card--confirming) {
        border-color: var(--primary-alt);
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
        outline: 2px solid var(--primary-alt);
        outline-offset: 2px;
    }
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

.confirm {
    cursor: auto;

    p {
        font-size: 1.3rem;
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
