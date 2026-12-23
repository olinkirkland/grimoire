<template>
    <span class="badge secondary relative inline-flex items-center py-1.5 px-3"><slot></slot></span>
</template>

<script setup lang="ts">
// A short tag (a path, a trait): secondary (14px) text on a 10% olive tint.
</script>

<style scoped lang="scss">
.badge {
    white-space: nowrap;

    &::before {
        content: '';
        position: absolute;
        inset: 0;
        border-radius: var(--radius);
        background-color: color-mix(in srgb, var(--primary) 10%, transparent);
    }
}
</style>
