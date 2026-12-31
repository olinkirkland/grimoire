<template>
    <Modal :open="open" :title="t('Worlds.Pick.title')" class="pick-world" data-pick-world @close="emit('close')">
        <p class="pick-world__intro secondary">{{ t('Worlds.Pick.intro') }}</p>
        <ul class="pick-world__list flex flex-col gap-3" data-pick-list>
            <li v-for="entry in worldStore.entries" :key="entry.id">
                <ListButton
                    class="flex-col items-start gap-1 px-5 py-4"
                    :class="{ disabled: entry.problems > 0 }"
                    :disabled="entry.problems > 0"
                    :data-pick-row="entry.id"
                    :data-disabled="entry.problems > 0 || undefined"
                    @click="emit('pick', entry.id)"
                >
                    <span class="h2 pick-world__name" data-pick-name>{{ entry.name }}</span>
                    <RichText
                        v-if="entry.description"
                        class="pick-world__description secondary"
                        :text="entry.description"
                        :variable="noAnswer"
                    />
                    <span v-if="entry.problems" class="pick-world__reason secondary" data-pick-reason>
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

/** There is no character yet, so a variable in a description has no answer to show. */
const noAnswer = () => '';
</script>

<style scoped lang="scss">
// The dialog is teleported, so its width is set from outside the scope.
:global(.modal.pick-world[role='dialog']) {
    max-width: 64rem;
}

.pick-world__intro,
.pick-world__description {
    color: var(--surface-dark);
}

.pick-world__list {
    list-style: none;
    max-height: 60vh;
    overflow-y: auto;
}

.pick-world__name {
    color: var(--primary-dark);
}

.pick-world__reason {
    font-style: italic;
    color: var(--danger-dark);
}
</style>
