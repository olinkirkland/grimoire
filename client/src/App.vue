<template>
    <div class="app-layout relative overflow-hidden flex flex-col">
        <div class="pattern absolute inset-0 pointer-events-none" aria-hidden="true"></div>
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
    isolation: isolate; // Own stacking context, so the pattern can sit under the pages (z-index -1) yet over this fill
}

// The worn-paper floral pattern behind every page
.pattern {
    z-index: -1;
    background-image: url('@/assets/images/floral.png');
    background-size: 20rem;
    opacity: 0.05;
}
</style>
