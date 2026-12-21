<template>
    <Modal :open="open" :title="t('Worlds.Pick.title')" class="pick-world" data-pick-world @close="emit('close')">
        <p class="pick-world__intro">{{ t('Worlds.Pick.intro') }}</p>
        <div class="grid grid-cols-2 gap-4 max-md:grid-cols-1">
            <Card
                v-for="entry in worldStore.entries"
                :key="entry.id"
                class="pick-world__card"
                :class="{ 'pick-world__card--disabled': entry.problems > 0 }"
                :data-pick-row="entry.id"
                :data-disabled="entry.problems > 0 || undefined"
            >
                <h3 class="pick-world__name" data-pick-name>{{ entry.name }}</h3>
                <RichText v-if="entry.description" class="pick-world__description grow" :text="entry.description" />
                <p v-if="entry.problems" class="pick-world__reason" data-pick-reason>
                    {{ t('Worlds.Pick.invalid', { count: entry.problems }, entry.problems) }}
                </p>
                <Button
                    primary
                    :disabled="entry.problems > 0"
                    data-action="pick-world"
                    @click="entry.problems ? undefined : emit('pick', entry.id)"
                >
                    <span>{{ t('Worlds.Pick.start') }}</span>
                    <i class="fas fa-arrow-right"></i>
                </Button>
            </Card>
        </div>
    </Modal>
</template>

<script setup lang="ts">
// Picks the world a new character is made in. Every library world is a card; one with problems is shown but
// can't be picked, with the reason. Like every modal it is teleported out of the page, so it shows Grimwild Light.
import Button from '@/components/ui/Button.vue';
import Card from '@/components/ui/Card.vue';
import Modal from '@/components/ui/Modal.vue';
import RichText from '@/components/ui/RichText.vue';
import { useWorldStore } from '@/store/world-store';
import { useI18n } from 'vue-i18n';

defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: []; pick: [worldId: string] }>();

const { t } = useI18n();
const worldStore = useWorldStore();
</script>

<style scoped lang="scss">
// The dialog is teleported, so its width is set from outside the scope.
:global(.modal.pick-world[role='dialog']) {
    max-width: 72rem;
}

.pick-world__intro,
.pick-world__description {
    font-size: 1.4rem;
    color: var(--surface-dark);
}

.pick-world__name {
    color: var(--primary-dark);
}

.pick-world__card--disabled {
    .pick-world__name,
    .pick-world__description {
        opacity: 0.6;
    }
}

.pick-world__reason {
    font-size: 1.3rem;
    font-style: italic;
    color: var(--danger-dark);
}
</style>
