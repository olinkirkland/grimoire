<template>
    <section class="world-panel w-full flex items-center justify-between gap-4 py-3 px-5" data-world-panel>
        <p class="grow">
            <span class="world-panel__label">{{ t('Worlds.Panel.label') }}</span>
        </p>
        <Button data-action="manage-worlds" @click="manageOpen = true">
            <span>{{ t('Worlds.Panel.manage') }}</span>
        </Button>
        <ManageWorldsModal :open="manageOpen" @close="manageOpen = false" />
    </section>
</template>

<script setup lang="ts">
// The way into the world library, at the foot of Home.
import ManageWorldsModal from '@/components/modals/ManageWorldsModal.vue';
import Button from '@/components/ui/Button.vue';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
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
</style>
