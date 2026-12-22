<template>
    <span
        class="drag-handle flex items-center justify-center"
        v-tooltip="t(horizontal ? 'Sortable.hint-horizontal' : 'Sortable.hint-vertical')"
        :aria-label="t('Sortable.reorder', { item })"
        role="button"
        tabindex="0"
        data-drag-handle
    >
        <i class="fas fa-grip-vertical" aria-hidden="true"></i>
    </span>
</template>

<script setup lang="ts">
// The grip of a row that drags to reorder (2x3 dots). Presentational: the list does the dragging and the Alt+arrow
// moves (`use-sortable` finds it by `data-drag-handle`). It takes focus ("Reorder <item>"), and is hidden until its
// row (a `.drag-host`) is hovered or focused, and shown during a drag; see `assets/scss/sortable.scss`.
// `horizontal` says the list runs left to right, for the key hint.
import { vTooltip } from '@/directives/tooltip';
import { useI18n } from 'vue-i18n';
defineProps<{ item: string; horizontal?: boolean }>();
const { t } = useI18n();
</script>
