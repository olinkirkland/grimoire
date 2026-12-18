<template>
    <section class="world-panel w-full flex items-center justify-between gap-4 py-3 px-5" data-world-panel>
        <p class="grow">
            <span class="world-panel__label">{{ t('Worlds.Panel.label') }}:&#32;</span>
            <strong class="world-panel__name" data-world-name>{{ worldStore.world.name }}</strong>
        </p>
        <Button data-action="manage-worlds" @click="manageOpen = true">
            <span>{{ t('Worlds.Panel.manage') }}</span>
        </Button>
        <ManageWorldsModal :open="manageOpen" @close="manageOpen = false" />
    </section>
</template>

<script setup lang="ts">
// The current world at the foot of Home, and the way into the world library.
import ManageWorldsModal from '@/components/modals/ManageWorldsModal.vue';
import Button from '@/components/ui/Button.vue';
import { useWorldStore } from '@/store/world-store';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const worldStore = useWorldStore();
const manageOpen = ref(false);
</script>

<style scoped lang="scss">
// A plain card: the world is context, not a call to action.
.world-panel {
    max-width: 60rem;
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
    background-color: var(--background);
}

.world-panel__label {
    color: var(--surface-dark);
}

.world-panel__name {
    color: var(--primary-dark);
}
</style>
