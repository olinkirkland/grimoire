<template>
    <section class="world-panel w-full flex flex-wrap items-center gap-4 py-3 px-5" data-world-panel>
        <i class="fas fa-globe"></i>
        <div class="flex flex-col grow">
            <span class="world-panel__label">{{ t('Worlds.Panel.label') }}</span>
            <strong class="world-panel__name" data-world-name>{{ worldStore.world.name }}</strong>
        </div>
        <Button data-action="manage-worlds" @click="manageOpen = true">
            <i class="fas fa-book"></i>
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

    > i {
        color: var(--surface-dark);
    }
}

.world-panel__label {
    font-size: 1.3rem;
    color: var(--surface-dark);
}

.world-panel__name {
    color: var(--primary-dark);
}
</style>
