<template>
    <div class="app-layout relative overflow-hidden flex flex-col">
        <router-view />
        <JsonInspector />
    </div>
</template>

<script setup lang="ts">
import JsonInspector from '@/components/JsonInspector.vue';
</script>

<style lang="scss">
@use '@/assets/scss/reset.scss';
@use '@/assets/scss/fonts.scss';
@use '@/assets/scss/variables.scss';
@use '@/assets/scss/styles.scss';

.app-layout {
    height: 100vh; // Works everywhere, but buggy on mobile Safari (includes address bar)
    height: 100dvh; // Uses the dynamic viewport height (iOS Safari)
    min-height: -webkit-fill-available; // Fallback for iOS Safari
    background-color: var(--surface);
}
</style>
