<template>
    <Button
        icon
        v-tooltip="t('Designer.Drawer.close')"
        :aria-label="t('Designer.Drawer.close')"
        data-action="close-drawer"
    >
        <i class="fas fa-times"></i>
    </Button>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import { useI18n } from 'vue-i18n';

// The drawer's close button: clears the selection (the parent listens for the click).
const { t } = useI18n();
</script>
