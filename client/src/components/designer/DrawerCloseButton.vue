<template>
    <button
        class="drawer-close p-1.5"
        :title="t('Designer.Drawer.close')"
        :aria-label="t('Designer.Drawer.close')"
        data-action="close-drawer"
    >
        <i class="fas fa-times"></i>
    </button>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

// The drawer's close button: clears the selection (the parent listens for the click).
const { t } = useI18n();
</script>

<style scoped lang="scss">
.drawer-close {
    border-radius: var(--radius);
    color: var(--surface-dark);

    i {
        color: inherit;
    }

    &:hover,
    &:focus-visible {
        color: var(--primary-dark);
        background-color: var(--overlay);
    }
}
</style>
