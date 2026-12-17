<template>
    <div
        class="card w-full max-w-full p-8 flex-none flex flex-col items-start gap-4"
        :class="[
            overflow ? 'card--allow-overflow overflow-visible' : 'overflow-y-auto overflow-x-hidden',
            { 'card--with-shadow': shadow, glass: glass }
        ]"
    >
        <slot></slot>
    </div>
</template>

<script setup lang="ts">
const props = defineProps({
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
    border-radius: 5px;
    background-color: var(--background);
    border: 1px solid var(--surface-border);

    &.glass {
        background: unset;
        box-shadow: var(--shadow-sm);
    }

    &--with-shadow {
        box-shadow: var(--shadow-sm);
    }
}

:deep(h3) {
    margin-bottom: 0.4rem;
}
</style>
