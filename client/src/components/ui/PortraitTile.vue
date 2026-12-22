<template>
    <button
        type="button"
        class="portrait-tile p-1.5 flex flex-col items-center gap-1.5"
        :class="{ 'portrait-tile--selected': selected }"
        :aria-pressed="selected ? 'true' : 'false'"
        :aria-label="label"
    >
        <span class="portrait-tile__image">
            <PortraitImage :src="src" alt="" />
        </span>
        <span class="portrait-tile__label">{{ label }}</span>
    </button>
</template>

<script setup lang="ts">
import PortraitImage from './PortraitImage.vue';

// One portrait to pick: a fixed 6x8rem (3:4) thumbnail over its label. `selected` outlines it in the theme's primary
// color. Attributes (data-*) and the click go to the button.
defineProps<{ src: string | null; label: string; selected?: boolean }>();
</script>

<style scoped lang="scss">
.portrait-tile {
    width: 7.2rem;
    background-color: var(--background);
    border: 1px solid var(--surface-border);
    border-radius: var(--radius);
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

.portrait-tile__image {
    display: block;
    width: 6rem;
}

// Words wrap whole; a single word too long for the tile is hyphenated rather than cut anywhere.
.portrait-tile__label {
    width: 100%;
    font-size: 1.1rem;
    line-height: 1.2;
    text-align: center;
    overflow-wrap: normal;
    word-break: normal;
    hyphens: auto;
}
</style>
