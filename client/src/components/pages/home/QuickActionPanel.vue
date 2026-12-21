<template>
    <Card shadow class="quick-actions" data-quick-actions>
        <template v-if="last">
            <h3 class="quick-actions__heading">{{ t('Home.continue-heading') }}</h3>
            <!-- The whole row continues; the Continue button inside it is the keyboard way in, and its click
                 bubbles to the row, so it fires once. -->
            <div
                class="quick-actions__row w-full px-5 py-4 flex items-center justify-between gap-4 max-md:flex-col max-md:items-start"
                data-continue-row
                @click="emit('continue', last.id)"
            >
                <div class="flex flex-col gap-1 min-w-0">
                    <span class="quick-actions__name" data-continue-name>{{ title }}</span>
                    <span class="quick-actions__meta" data-continue-meta>{{ meta }}</span>
                </div>
                <Button primary data-action="continue" :aria-label="t('Home.continue-named', { name: last.name })">
                    <i class="fas fa-play"></i>
                    <span>{{ t('Home.continue') }}</span>
                </Button>
            </div>
            <hr class="quick-actions__rule w-full" />
        </template>
        <h2 v-else class="quick-actions__start">{{ t('Home.getting-started') }}</h2>
        <div class="flex flex-wrap gap-4">
            <Button primary data-action="new-character" @click="emit('new')">
                <i class="fas fa-plus-circle"></i>
                <span>{{ t('HomeDeck.new') }}</span>
            </Button>
            <Button data-action="load" @click="emit('import-character')">
                <i class="fas fa-folder-open"></i>
                <span>{{ t('HomeDeck.load') }}</span>
            </Button>
            <Button data-action="import-world" @click="emit('import-world')">
                <i class="fas fa-globe"></i>
                <span>{{ t('Home.import-world') }}</span>
            </Button>
        </div>
    </Card>
</template>

<script setup lang="ts">
// Home's raised panel: with characters, a row to continue the last one, then the ways to start; with none, just
// the ways to start under a "Getting Started" title.
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import type { CharacterSummary } from '@/utils/character-summary';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps<{ last: CharacterSummary | null; edited?: string | null }>();
const emit = defineEmits<{ continue: [id: string]; new: []; 'import-character': []; 'import-world': [] }>();
const { t } = useI18n();

/** "Ilsa (Wizard)", or just the name before a path is picked. */
const title = computed(() => (props.last?.path ? `${props.last.name} (${props.last.path})` : (props.last?.name ?? '')));
/** "Grimwild · Last edited 2 days ago", or just the world. */
const meta = computed(() => [props.last?.world, props.edited].filter(Boolean).join(' · '));
</script>

<style scoped lang="scss">
.quick-actions__heading {
    font-size: 1.4rem;
    letter-spacing: 0.1rem;
}

.quick-actions__row {
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
    background-color: var(--overlay);
    cursor: pointer;
    transition: border-color 0.15s ease-in-out;

    &:hover {
        border-color: var(--primary-dark);
    }
}

.quick-actions__name {
    font-family: var(--title);
    font-size: 2rem;
    font-weight: 700;
    color: var(--secondary-dark);
    overflow-wrap: anywhere;
}

.quick-actions__meta {
    font-size: 1.4rem;
    color: var(--surface-dark);
}

.quick-actions__rule {
    border: none;
    border-top: 1px solid var(--surface-border);
}
</style>
