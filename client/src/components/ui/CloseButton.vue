<template>
    <button
        type="button"
        class="close flex items-center justify-center shrink-0"
        data-modal-close
        @click="emit('close')"
    >
        <i class="fas fa-times"></i>
    </button>
</template>

<script setup lang="ts">
const emit = defineEmits<{ close: [] }>();
</script>

<style lang="scss" scoped>
.close {
    width: 3.2rem;
    height: 3.2rem;
    background: transparent;
    cursor: pointer;
    color: var(--surface-dark);
    border-radius: var(--radius);

    &:hover {
        color: var(--primary-dark);
        background: var(--overlay);
    }
}
</style>
