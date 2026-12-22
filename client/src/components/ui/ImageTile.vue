<template>
    <button
        type="button"
        class="image-tile p-1.5"
        :class="{ 'image-tile--selected': selected }"
        :aria-pressed="selected ? 'true' : 'false'"
        :aria-label="label"
    >
        <span class="image-tile__image">
            <ImageFrame :src="src" alt="" />
        </span>
    </button>
</template>

<script setup lang="ts">
import ImageFrame from './ImageFrame.vue';

// One image to pick: a fixed thumbnail (6x8rem, or the theme's `--image-*` size and shape) with no caption; `label` names it for screen readers only.
// `selected` outlines it in the theme's primary color. Attributes (data-*) and the click go to the button.
defineProps<{ src: string | null; label: string; selected?: boolean }>();
</script>

<style scoped lang="scss">
.image-tile {
    display: block;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: var(--image-radius);
    cursor: pointer;
    transition: border-color 0.15s ease-in-out;

    &:hover {
        border-color: var(--primary);
    }

    &:focus {
        outline: none;
    }

    &:focus-visible {
        outline: 2px solid var(--primary-dark);
        outline-offset: 2px;
    }

    &--selected {
        border-color: var(--primary);
        box-shadow: 0 0 0 2px var(--primary);
    }
}

.image-tile__image {
    display: block;
    width: var(--image-size);
}
</style>
