<template>
    <div
        class="card w-full max-w-full p-8 flex-none flex flex-col items-start gap-4"
        :class="[
            overflow ? 'card--allow-overflow overflow-visible' : 'overflow-y-auto overflow-x-hidden',
            { 'card--with-shadow': shadow, 'card--inset': inset, glass: glass }
        ]"
    >
        <slot></slot>
    </div>
</template>

<script setup lang="ts">
// A paper card: `background` fill on a `card-edge` border (the `surface-border` color, or none in a theme
// that uses `card-shadow` instead). `shadow` lifts it off the page;
// `inset` is an area inside another card (pick lists, zebra rows) on the `overlay` tint.
defineProps({
    inset: {
        type: Boolean,
        default: false
    },
    overflow: {
        type: Boolean,
        default: false
    },
    shadow: {
        type: Boolean,
        default: false
    },
    glass: {
        type: Boolean,
        default: false
    }
});
</script>

<style lang="scss" scoped>
.card {
    border-radius: var(--radius);
    background-color: var(--background);
    border: 1px solid var(--card-edge);
    box-shadow: var(--card-shadow);

    &.glass {
        background: unset;
        box-shadow: var(--shadow-sm);
    }

    &--with-shadow {
        box-shadow: var(--shadow-sm);
    }

    &--inset {
        padding: 1rem;
        background-color: var(--overlay);
        box-shadow: none;
    }
}

:deep(h3) {
    margin-bottom: 0.4rem;
}
</style>
