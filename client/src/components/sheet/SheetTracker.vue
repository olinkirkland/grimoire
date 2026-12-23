<template>
    <div class="flex flex-col items-center gap-0.5" :data-tracker="tracker.kind">
        <span class="sheet-tracker__label">{{ tracker.label }}</span>
        <template v-if="tracker.kind === 'boxes'">
            <span v-if="tracker.count" class="flex flex-wrap justify-center gap-0.5" data-boxes>
                <Bubble v-for="box in tracker.count" :key="box" shape="square" :size="14" />
            </span>
            <span v-if="tracker.growth" class="flex flex-wrap items-center justify-center gap-0.5" data-growth>
                <span aria-hidden="true">+</span>
                <span class="sr-only">{{ t('Create.Tracker.growth', { count: tracker.growth }, tracker.growth) }}</span>
                <Bubble v-for="box in tracker.growth" :key="box" shape="square" :size="14" faded />
            </span>
        </template>
        <template v-else>
            <span class="sheet-tracker__write" :class="`sheet-tracker__write--${tracker.kind}`" data-write></span>
            <span class="sheet-tracker__start">{{ start }}</span>
        </template>
    </div>
</template>

<script setup lang="ts">
import Bubble from '@/components/ui/Bubble.vue';
import type { Tracker } from '@/schema/world';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

// A talent's tracker, always empty: boxes to mark (those unlocked later after a "+"), or a space to write the dice
// left of a pool (square) or a count (wide), with what it starts at below.
const props = defineProps<{ tracker: Tracker }>();
const { t } = useI18n();

const start = computed(() => {
    const { kind, count, growth } = props.tracker;
    const amount = kind === 'pool' ? t('Create.Tracker.pool', { count }) : String(count);
    const starts = t('Sheet.starts-at', { amount });
    return growth ? `${starts}, ${t('Create.Tracker.growth', { count: growth }, growth)}` : starts;
});
</script>

<style scoped lang="scss">
.sheet-tracker__label {
    font-size: 7pt;
    font-weight: bold;
    text-align: center;
    text-transform: uppercase;
}

.sheet-tracker__start {
    font-size: 6.5pt;
    font-style: italic;
    text-align: center;
}

.sheet-tracker__write {
    width: 0.32in;
    height: 0.32in;
    border: 1pt solid var(--sheet-ink);
    border-radius: 3pt;
    background-color: var(--sheet-paper);
}

.sheet-tracker__write--counter {
    width: 0.6in;
}
</style>
