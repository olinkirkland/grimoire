<template>
    <div class="loading-state">
        <i class="fas fa-spinner fa-spin"></i>
        <p>{{ text }}</p>
    </div>
</template>

<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<style scoped lang="scss">
.loading-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    padding: 4rem 1rem;
}
</style>
