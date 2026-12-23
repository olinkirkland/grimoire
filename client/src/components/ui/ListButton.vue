<template>
    <button
        type="button"
        class="list-button flex items-center gap-3 w-full"
        :class="[
            flat ? 'list-button--flat py-1.5 px-3' : 'p-3',
            state ? `list-button--${state}` : '',
            state === 'minus' ? 'muted' : ''
        ]"
    >
        <slot></slot>
    </button>
</template>

<script setup lang="ts">
// A full-width, left-aligned clickable row: quiet by default, olive on hover and focus.
// `state` marks it: 'plus' (picked, olive and bold) or 'minus' (rejected, struck through and faded).
// `flat` drops the border and tightens the padding, for dense grids. Attributes (data-*, aria-*) go to the button.
defineProps<{
    state?: 'plus' | 'minus' | 'none';
    flat?: boolean;
}>();
</script>

<style scoped lang="scss">
.list-button {
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
    cursor: pointer;
    text-align: left;

    &:hover:not(:disabled, [aria-disabled='true']) {
        border-color: var(--primary);
    }

    // Disabled: the default cursor and no hover (#146). `aria-disabled` keeps the button focusable, so a tooltip can
    // tell keyboard users why.
    &:disabled,
    &[aria-disabled='true'] {
        cursor: default;
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 0.2rem;
    }

    &--flat {
        background: none;
        border-color: transparent;
        font-style: italic;

        &:hover:not(:disabled) {
            background-color: var(--background);
            border-color: transparent;
        }
    }

    &--plus {
        color: var(--primary-dark);
        font-weight: bold;
    }

    &--minus {
        :deep(.list-button__label) {
            text-decoration: line-through;
        }
    }
}
</style>
