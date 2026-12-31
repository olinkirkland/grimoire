<template>
    <button type="button" class="text-link" :class="{ disabled }" :disabled="disabled">
        <small><slot></slot></small>
    </button>
</template>

<script setup lang="ts">
// A small underlined text link that acts as a button. Attributes (aria-label, data-*) go to the button.
// Disabled, it is dimmed, without the underline or a hover.
defineProps<{ disabled?: boolean }>();
</script>

<style scoped lang="scss">
.text-link {
    background: none;
    border: 0;
    color: var(--primary-dark);

    &:not(:disabled) {
        cursor: pointer;
        text-decoration: underline;
    }

    &:not(:disabled):hover {
        color: var(--primary);
    }
}
</style>
