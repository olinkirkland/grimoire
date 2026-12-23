<template>
    <span
        class="drag-handle flex items-center justify-center"
        v-tooltip="t('Sortable.hint')"
        aria-hidden="true"
        data-drag-handle
    >
        <i class="fas fa-grip-vertical"></i>
    </span>
</template>

<script setup lang="ts">
// The grip of a row that drags to reorder (2x3 dots), for the mouse only: it has no keyboard focus or role, and
// is hidden from assistive technology. Presentational: the list does the dragging (`use-sortable` finds it by
// `data-drag-handle`). It is hidden until its row (a `.drag-host`) is hovered or focused within, and shown during a
// drag; see `assets/scss/sortable.scss`.
import { vTooltip } from '@/directives/tooltip';
import { useI18n } from 'vue-i18n';
const { t } = useI18n();
</script>
