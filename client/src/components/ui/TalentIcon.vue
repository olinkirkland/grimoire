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
