<template>
    <ul class="flex flex-col gap-1">
        <li v-for="(row, index) in content.rows" :key="index" class="flex items-center gap-2" data-mark-row>
            <span v-if="row.label" class="sheet-marks__label">{{ row.label }}</span>
            <span class="flex flex-wrap gap-0.5">
                <Bubble
                    v-for="mark in row.count"
                    :key="mark"
                    :shape="row.shape === 'circle' ? 'round' : 'square'"
                    :size="16"
                />
            </span>
        </li>
    </ul>
</template>

<script setup lang="ts">
import Bubble from '@/components/ui/Bubble.vue';
import type { SheetContentOf } from '@/schema/sheet';
import type { SheetContext } from './sheet-context';

// Rows of empty boxes or circles to mark in pencil, each with an optional label.
defineProps<{ content: SheetContentOf<'marks'>; context: SheetContext }>();
</script>

<style scoped lang="scss">
.sheet-marks__label {
    font-weight: bold;
}
</style>
