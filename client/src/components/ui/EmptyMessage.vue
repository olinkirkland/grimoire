<template>
    <p class="empty-message secondary"><slot></slot></p>
</template>

<script setup lang="ts">
// A "nothing here yet" message: an italic, muted line of secondary text (14px) where a list or panel has no content.
</script>

<style scoped lang="scss">
.empty-message {
    font-style: italic;
    color: var(--surface-dark);
}
</style>
