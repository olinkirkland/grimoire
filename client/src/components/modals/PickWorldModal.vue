<template>
    <Modal :open="open" :title="t('Worlds.Pick.title')" class="pick-world" data-pick-world @close="emit('close')">
        <p class="pick-world__intro">{{ t('Worlds.Pick.intro') }}</p>
        <ul class="pick-world__list flex flex-col gap-3" data-pick-list>
            <li v-for="entry in worldStore.entries" :key="entry.id">
                <ListButton
                    class="pick-world__card flex-col items-start gap-1 px-5 py-4"
                    :class="{ 'pick-world__card--disabled': entry.problems > 0 }"
                    :disabled="entry.problems > 0"
                    :data-pick-row="entry.id"
                    :data-disabled="entry.problems > 0 || undefined"
                    @click="emit('pick', entry.id)"
                >
                    <span class="pick-world__name" data-pick-name>{{ entry.name }}</span>
                    <RichText v-if="entry.description" class="pick-world__description" :text="entry.description" />
                    <span v-if="entry.problems" class="pick-world__reason" data-pick-reason>
                        {{ t('Worlds.Pick.invalid', { count: entry.problems }, entry.problems) }}
                    </span>
                </ListButton>
            </li>
        </ul>
    </Modal>
</template>

<script setup lang="ts">
// Picks the world a new character is made in. Every library world is a full-width button card; one with problems is shown faded but
// can't be picked, with the reason. Like every modal it is teleported out of the page, so it shows Grimwild Light.
import ListButton from '@/components/ui/ListButton.vue';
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
    max-width: 64rem;
}

.pick-world__intro,
.pick-world__description {
    font-size: 1.4rem;
    color: var(--surface-dark);
}

.pick-world__list {
    list-style: none;
    max-height: 60vh;
    overflow-y: auto;
}

.pick-world__name {
    font-family: var(--title);
    font-size: 1.8rem;
    font-weight: 700;
    color: var(--primary-dark);
}

.pick-world__card--disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.pick-world__reason {
    font-size: 1.3rem;
    font-style: italic;
    color: var(--danger-dark);
}
</style>
