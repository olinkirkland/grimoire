<template>
    <span class="badge secondary relative inline-flex items-center py-1.5 px-3" :class="tone && `badge--${tone}`">
        <slot></slot>
    </span>
</template>

<script setup lang="ts">
// A short tag (a path, a trait): secondary (14px) text on a 10% olive tint. With a `tone`, a state: solid green or yellow.
defineProps<{ tone?: 'success' | 'warning' }>();
</script>

<style scoped lang="scss">
.badge {
    white-space: nowrap;
    border-radius: var(--radius);
    background-color: color-mix(in srgb, var(--primary) 10%, transparent);
}

.badge--success {
    color: var(--on-success);
    background-color: var(--success);
}

.badge--warning {
    color: var(--on-warning);
    background-color: var(--warning);
}
</style>
