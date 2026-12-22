<template>
    <span class="badge relative inline-flex items-center py-1.5 px-3"><slot></slot></span>
</template>

<script setup lang="ts">
// A short tag (a path, a trait): 14px text on a 10% olive tint.
</script>

<style scoped lang="scss">
.badge {
    font-size: 1.4rem;
    white-space: nowrap;

    &::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: var(--radius);
        background-color: var(--primary);
        opacity: 0.1;
    }

    :deep(*) {
        font-size: inherit;
    }
}
</style>
