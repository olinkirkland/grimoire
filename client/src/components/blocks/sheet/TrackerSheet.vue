<template>
    <div class="tracker-sheet">
        <span class="tracker-sheet__label">{{ block.label }}</span>
        <span v-if="block.kind === 'counter'" class="tracker-sheet__counter">{{ block.count }}</span>
        <span v-else class="tracker-sheet__marks">
            <Bubble v-for="n in block.count" :key="`m${n}`" :shape="shape" :size="14" />
            <Bubble v-for="n in block.growth ?? 0" :key="`g${n}`" :shape="shape" :size="14" faded />
        </span>
    </div>
</template>

<script setup lang="ts">
import Bubble from '@/components/ui/Bubble.vue';
import type { TrackerBlock } from '@/blocks/tracker';
import { computed } from 'vue';
import type { SheetViewProps } from './types';

// Printed empty: the player marks boxes and dice by hand. Pools are circles, boxes are squares;
// growth boxes are grey until a level-up unlocks them.
const props = defineProps<SheetViewProps<TrackerBlock>>();
const shape = computed(() => (props.block.kind === 'pool' ? 'round' : 'square'));
</script>

<style scoped lang="scss">
.tracker-sheet {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    font-size: 11px;
}

.tracker-sheet__label {
    font-weight: 700;
}

.tracker-sheet__marks {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 2px;
}

.tracker-sheet__counter {
    min-width: 28px;
    text-align: center;
    border: 1.5px solid #111;
    border-radius: 3px;
}
</style>
