<template>
    <div class="stats-sheet">
        <div v-for="stat in block.stats" :key="stat.id" class="stats-sheet__stat">
            <span class="stats-sheet__label">{{ stat.label }}</span>
            <span class="stats-sheet__value">{{ rating(stat.id) }}</span>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { StatsBlock } from '@/blocks/stats';
import type { SheetViewProps } from './types';

const props = defineProps<SheetViewProps<StatsBlock>>();

function rating(id: string): string {
    const raw: unknown = props.fields[props.block.bind];
    const value = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>)[id] : undefined;
    return typeof value === 'number' ? String(value) : '';
}
</script>

<style scoped lang="scss">
.stats-sheet {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(60px, 1fr));
    gap: 6px;
}

.stats-sheet__stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    border: 1.5px solid #111;
    border-radius: 4px;
    padding: 4px 2px;
}

.stats-sheet__label {
    font-size: 9px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}

.stats-sheet__value {
    min-height: 26px;
    font-size: 20px;
    line-height: 26px;
    color: var(--sheet-ink, #111);
}
</style>
