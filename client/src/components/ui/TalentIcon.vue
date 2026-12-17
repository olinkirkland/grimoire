<template>
    <svg
        class="talent-icon inline-block shrink-0"
        :class="{ 'talent-icon--core': core }"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linejoin="round"
        :role="label ? 'img' : undefined"
        :aria-hidden="label ? undefined : 'true'"
        :aria-label="label || undefined"
        focusable="false"
    >
        <path d="M12 2 22 12 12 22 2 12Z" />
        <path v-if="core" d="M12 7 17 12 12 17 7 12Z" fill="currentColor" />
    </svg>
</template>

<script setup lang="ts">
// The talent marker: an outline diamond for a talent, a diamond with a filled inset for a core talent.
// It takes the size and color of the text around it. Hidden from screen readers unless given a label.
defineProps<{ core?: boolean; label?: string }>();
</script>

<style scoped lang="scss">
.talent-icon {
    width: 1em;
    height: 1em;
    vertical-align: -0.125em;
}
</style>
