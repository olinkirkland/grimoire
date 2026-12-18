<template>
    <div class="notice flex items-center gap-4 py-3 px-5 w-full" role="status">
        <i class="fas fa-info-circle"></i>
        <p class="grow">{{ message }}</p>
        <Button icon type="button" :aria-label="dismissLabel" @click="emit('dismiss')">
            <i class="fas fa-times"></i>
        </Button>
    </div>
</template>

<script setup lang="ts">
import Button from './Button.vue';

// A short message the player can dismiss.
defineProps<{ message: string; dismissLabel: string }>();
const emit = defineEmits<{ dismiss: [] }>();
</script>

<style scoped lang="scss">
// A card with a gold edge on the left: gold is for messages, never for actions (olive) or danger (red).
.notice {
    border: 1px solid var(--surface-border);
    border-left: 0.4rem solid var(--color-gold);
    border-radius: var(--radius);
    background-color: var(--background);
    box-shadow: var(--shadow-sm);

    > i {
        color: var(--color-gold);
    }

    p {
        font-size: 1.4rem;
    }
}
</style>
