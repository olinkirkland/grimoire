<template>
    <ul class="flex flex-wrap justify-around gap-2">
        <li v-for="stat in stats" :key="stat.id" class="flex flex-col items-center" :data-stat="stat.id">
            <span class="sheet-stats__label">{{ stat.label }}</span>
            <span class="sheet-stats__box flex items-center justify-center" data-value>{{ stat.value ?? '' }}</span>
        </li>
    </ul>
</template>

<script setup lang="ts">
import type { SheetContentOf } from '@/schema/sheet';
import { computed } from 'vue';
import { sheetStats, type SheetContext } from './sheet-context';

// A box per stat with its value; empty boxes without an answer.
const props = defineProps<{ content: SheetContentOf<'stats'>; context: SheetContext }>();
const stats = computed(() => sheetStats(props.context, props.content.bind));
</script>

<style scoped lang="scss">
.sheet-stats__label {
    font-family: var(--title);
    font-size: 9pt;
    font-weight: 700;
}

.sheet-stats__box {
    width: 0.5in;
    height: 0.5in;
    border: 1.5pt solid var(--sheet-ink);
    border-radius: 4pt;
    background-color: var(--sheet-paper);
    font-size: 20pt;
    line-height: 1;
}
</style>
