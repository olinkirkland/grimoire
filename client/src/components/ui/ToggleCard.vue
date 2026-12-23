<template>
    <div class="toggle-card" :class="{ selected: props.selected, dimmed: props.dimmed, disabled: props.dimmed }">
        <slot></slot>
    </div>
</template>

<script setup lang="ts">
// One cell of a ledger: the options of a choice share one ruled grid (the grid and its rules
// live in the parent). A chosen cell is a flat `primary-light` fill; `dimmed` fades a cell that
// can no longer be picked because the pick limit is reached.
const props = defineProps({
    selected: Boolean,
    dimmed: Boolean
});
</script>

<style scoped lang="scss">
.toggle-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 100%;
    padding: 1rem 1.2rem;
    cursor: pointer;
    text-align: center;
    transition: opacity 0.2s ease-in-out; // the dimming fades

    :deep(em) {
        text-align: center;
        font-size: 1.2rem;
        color: var(--surface-dark);
    }

    &:focus-visible {
        outline: 2px solid var(--primary);
        outline-offset: -2px;
    }

    &.selected {
        background-color: var(--primary-light);

        :deep(em) {
            color: color-mix(in srgb, var(--primary-dark) 70%, transparent);
        }
    }

    // Can't be picked: no pointer cursor (#146)
    &.dimmed {
        cursor: default;
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
}
</style>
