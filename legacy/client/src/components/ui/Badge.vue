<template>
    <div class="badge inline-flex items-center px-3 py-1.5 relative">
        <div class="background absolute top-0 left-0 z-0 w-full h-full"></div>
        <slot></slot>
    </div>
</template>

<script setup lang="ts"></script>

<style scoped lang="scss">
.badge {
    > :not(.background) {
        white-space: nowrap;
        font-size: 1.4rem;
        z-index: 1;
    }

    .background {
        opacity: 0.1;
        background-color: var(--primary);
        border-radius: 5px;
    }
}
</style>
