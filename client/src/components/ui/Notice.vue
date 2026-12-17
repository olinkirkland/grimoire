<template>
    <div class="notice flex items-center gap-4 py-3 px-5 w-full" role="status">
        <i class="fas fa-info-circle"></i>
        <p class="grow">{{ message }}</p>
        <button type="button" class="notice__dismiss px-2" :aria-label="dismissLabel" @click="emit('dismiss')">
            <i class="fas fa-times"></i>
        </button>
    </div>
</template>

<script setup lang="ts">
// A short message the player can dismiss.
defineProps<{ message: string; dismissLabel: string }>();
const emit = defineEmits<{ dismiss: [] }>();
</script>

<style scoped lang="scss">
.notice {
    border: 1px solid var(--color-gold);
    border-radius: 5px;
    background-color: var(--background);
    box-shadow: var(--shadow-sm);
}

.notice__dismiss {
    background: none;
    border: none;
    cursor: pointer;
}
</style>
