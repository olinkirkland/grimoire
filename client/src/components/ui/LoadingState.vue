<template>
    <div class="loading-state flex flex-col items-center! gap-4 py-16 px-4">
        <i class="fas fa-spinner fa-spin"></i>
        <p>{{ text }}</p>
    </div>
</template>

<script setup lang="ts">
defineProps<{ text: string }>();
</script>
