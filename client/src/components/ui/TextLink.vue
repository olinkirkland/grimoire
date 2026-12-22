<template>
    <button type="button" class="text-link">
        <slot></slot>
    </button>
</template>

<script setup lang="ts">
// A small underlined text link that acts as a button. Attributes (aria-label, data-*) go to the button.
</script>

<style scoped lang="scss">
.text-link {
    background: none;
    border: 0;
    padding: 0;
    color: var(--primary-dark);
    cursor: pointer;
    font: inherit;
    font-size: 1.2rem;
    text-decoration: underline;

    &:hover {
        color: var(--primary);
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 0.2rem;
    }
}
</style>
