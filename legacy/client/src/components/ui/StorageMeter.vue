<template>
    <div class="storage-meter flex items-center gap-4">
        <i class="muted fas fa-hdd"></i>
        <p class="percentage muted ml-2">{{ percentageText }}%</p>
        <div class="progress-bar grow h-4 relative w-32 overflow-hidden">
            <div class="progress h-full min-w-1" :style="{ width: percentage + '%' }"></div>
        </div>
        <p class="muted">
            {{ bytesToReadable(props.usedBytes) }} /
            {{ bytesToReadable(props.maxBytes) }}
        </p>
    </div>
</template>

<script setup lang="ts">
import { bytesToReadable } from '@/utils/storage-util';
import { computed } from 'vue';

const props = defineProps({
    usedBytes: {
        type: Number,
        required: true
    },
    maxBytes: {
        type: Number,
        required: true
    }
});

const percentage = computed(() => {
    return (props.usedBytes / props.maxBytes) * 100;
});

const percentageText = computed(() => {
    if (percentage.value < 1) return '<1';
    return percentage.value.toFixed(2);
});
</script>

<style lang="scss" scoped>
.storage-meter {
    font-size: 1.2rem;
    color: var(--on-surface);
    gap: 1.2em;

    p {
        font-size: 1.4rem;
        color: var(--surface-alt);
    }

    .progress-bar {
        background-color: var(--overlay);
        border-radius: 99px;

        .progress {
            background-color: var(--primary);
        }
    }
}
</style>
