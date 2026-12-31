<template>
    <button type="button" class="list-button panel hover-edge flex items-center gap-3 w-full p-3">
        <slot></slot>
    </button>
</template>

<script setup lang="ts">
// A full-width, left-aligned clickable row: quiet by default, olive on hover and focus.
// Attributes (data-*, aria-*) go to the button.
</script>

<style scoped lang="scss">
.list-button {
    cursor: pointer;
    text-align: left;

    // Disabled: the default cursor and no hover (#146). `aria-disabled` keeps the button focusable, so a tooltip can
    // tell keyboard users why.
    &:disabled,
    &[aria-disabled='true'] {
        cursor: default;
    }
}
</style>
