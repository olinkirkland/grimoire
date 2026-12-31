<template>
    <span
        class="badge secondary relative inline-flex items-center py-1.5 px-3"
        :class="`badge--${variant ?? 'default'}`"
        :style="{ color, backgroundColor: background }"
    >
        <slot></slot>
    </span>
</template>

<script setup lang="ts">
// A short tag (a path, a state): secondary (14px) text on a soft tint. The variant says what it means: `default` is a
// neutral label, `success` something right, `caution` something to look at again, `danger` something wrong. Each theme
// sets their colors. `color` and `background` (any CSS color) replace them, for the rare design that needs its own.
defineProps<{ variant?: 'default' | 'success' | 'caution' | 'danger'; color?: string; background?: string }>();
</script>

<style scoped lang="scss">
.badge {
    white-space: nowrap;
    border-radius: var(--radius);
}

.badge--default {
    background-color: color-mix(in srgb, var(--primary) 10%, transparent);
}

// The text color, and a tint of the same color behind it.
@each $variant in success, caution, danger {
    .badge--#{$variant} {
        color: var(--#{$variant});
        background-color: color-mix(in srgb, var(--#{$variant}) 16%, transparent);
    }
}
</style>
