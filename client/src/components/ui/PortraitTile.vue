<template>
    <button
        type="button"
        class="portrait-tile w-full p-1.5 flex flex-col gap-1.5"
        :class="{ 'portrait-tile--selected': selected }"
        :aria-pressed="selected ? 'true' : 'false'"
        :aria-label="label"
    >
        <PortraitImage :src="src" alt="" />
        <span class="portrait-tile__label">{{ label }}</span>
    </button>
</template>

<script setup lang="ts">
import PortraitImage from './PortraitImage.vue';

// One portrait to pick: a square thumbnail over its label. `selected` outlines it in the theme's primary color.
// Attributes (data-*) and the click go to the button.
defineProps<{ src: string | null; label: string; selected?: boolean }>();
</script>

<style scoped lang="scss">
.portrait-tile {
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

.portrait-tile__label {
    font-size: 1.2rem;
    line-height: 1.2;
    text-align: center;
    overflow-wrap: anywhere;
}
</style>
