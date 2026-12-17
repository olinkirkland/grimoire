<template>
    <article class="new-card h-full p-6 flex flex-col items-center gap-3" :aria-label="t('HomeDeck.new-title')">
        <i class="corner fas fa-book-open" aria-hidden="true"></i>
        <div class="emblem my-2 flex items-center justify-center" aria-hidden="true">
            <i class="fas fa-dice-d20"></i>
        </div>
        <h2 class="title">{{ t('HomeDeck.new-title') }}</h2>
        <p class="invitation">
            {{ worldName ? t('HomeDeck.invitation-world', { world: worldName }) : t('HomeDeck.invitation') }}
        </p>
        <div class="mt-auto pt-3">
            <Button primary @click="emit('create')">
                <i class="fas fa-plus-circle"></i>
                <span>{{ t('HomeDeck.create') }}</span>
            </Button>
        </div>
    </article>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import Button from './Button.vue';

defineProps<{ worldName?: string }>();
const emit = defineEmits<{ create: [] }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.new-card {
    min-height: 34rem;
    border: 2px dashed var(--surface-border);
    border-radius: 5px;
    background-color: var(--overlay);
    text-align: center;
}

.corner {
    font-size: 2rem;
    color: var(--primary-alt);
}

.emblem {
    width: 9rem;
    height: 9rem;

    i {
        font-size: 6.4rem;
        color: var(--primary);
        opacity: 0.8;
    }
}

.title {
    font-family: var(--display);
    font-size: 2.6rem;
    color: var(--primary-alt);
}

.invitation {
    opacity: 0.75;
}
</style>
