<template>
    <span
        class="talent-icon"
        :role="label ? 'img' : undefined"
        :aria-hidden="label ? undefined : 'true'"
        :aria-label="label || undefined"
    >
        {{ core ? '◈' : '⬦' }}
    </span>
</template>

<script setup lang="ts">
// The talent marker: a small diamond for a talent, a diamond with a filled inset for a core talent. A text character, so
// it takes the size and color of the text around it. Hidden from screen readers unless given a label.
defineProps<{ core?: boolean; label?: string }>();
</script>

<style scoped lang="scss">
.talent-icon {
    display: inline-block;
    line-height: 1;
    vertical-align: baseline;
    user-select: none;
}
</style>
