<template>
    <span
        class="drag-handle flex items-center justify-center"
        v-tooltip="label"
        :aria-label="label"
        role="img"
        data-drag-handle
    >
        <i class="fas fa-grip-vertical" aria-hidden="true"></i>
    </span>
</template>

<script setup lang="ts">
// The grip of a row that drags to reorder (2x3 dots). Presentational: the list does the dragging (`use-sortable`
// finds it by `data-drag-handle`). It is hidden until its row (a `.drag-host`) is hovered or focused, and shown
// during a drag; see `assets/scss/sortable.scss`.
import { vTooltip } from '@/directives/tooltip';
defineProps<{ label: string }>();
</script>
