<template>
    <button
        v-tooltip="label"
        type="button"
        class="mini-button flex items-center justify-center shrink-0"
        :aria-label="label"
    >
        <slot />
    </button>
</template>

<script setup lang="ts">
import { vTooltip } from '@/directives/tooltip';

// A small borderless icon button (the icon is the slot). `label` is its tooltip and its name for assistive tech.
defineProps<{ label: string }>();
</script>

<style lang="scss" scoped>
.mini-button {
    width: 2.8rem;
    height: 2.8rem;
    background: transparent;
    font-size: 1rem;
    cursor: pointer;
    color: var(--surface-dark);
    border-radius: var(--radius);

    &:hover {
        color: var(--primary-dark);
        background: var(--overlay);
    }
}
</style>
