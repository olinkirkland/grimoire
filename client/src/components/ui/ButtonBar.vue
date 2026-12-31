<template>
    <div class="button-bar flex items-stretch gap-0" :class="{ 'full-width w-full': fullWidth }">
        <slot></slot>
    </div>
</template>

<script setup lang="ts">
defineProps({
    fullWidth: {
        type: Boolean,
        default: false
    }
});
</script>

<style scoped lang="scss">
.button-bar {
    :deep(button > .btn__content) {
        border-radius: 0;
    }

    :deep(button > .btn__shadow) {
        border-radius: 0;
    }

    // The ends are round. A button may sit in a wrapper, such as one that holds its tooltip.
    :deep(> button:first-child > *),
    :deep(> :first-child > button > *) {
        border-top-left-radius: 5px;
        border-bottom-left-radius: 5px;
    }

    :deep(> button:last-child > *),
    :deep(> :last-child > button > *) {
        border-top-right-radius: 5px;
        border-bottom-right-radius: 5px;
    }
}

.button-bar.full-width {
    :deep(button) {
        flex: 1;
        > .btn__content {
            justify-content: center;
        }
    }
}
</style>
