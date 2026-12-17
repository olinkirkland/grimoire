<template>
    <div
        class="step-frame max-w-384 w-full h-full mx-auto flex-none overflow-y-auto overflow-x-hidden p-4 flex-col items-center gap-4"
    >
        <slot></slot>
    </div>
</template>

<script setup lang="ts"></script>

<style scoped lang="scss">
.step-frame {
    scrollbar-width: none;
    display: flex;
}
</style>
