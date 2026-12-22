<template>
    <div class="app-layout relative overflow-hidden flex flex-col">
        <div class="pattern absolute inset-0 pointer-events-none" aria-hidden="true"></div>
        <router-view v-slot="{ Component }">
            <Transition name="page-transition" mode="out-in">
                <component :is="Component" />
            </Transition>
        </router-view>
        <JsonInspector />
        <Tooltip :id="TOOLTIP_ID" :text="tooltipState.text" :anchor="tooltipState.anchor" />
    </div>
</template>

<script setup lang="ts">
import JsonInspector from '@/components/JsonInspector.vue';
import Tooltip from '@/components/ui/Tooltip.vue';
import { TOOLTIP_ID, tooltipState } from '@/controllers/tooltip';
import { applyTheme, DEFAULT_THEME } from '@/utils/theme';

// The app shows Grimwild Light; a world's theme is set only on that world's own pages (utils/theme.ts).
applyTheme(DEFAULT_THEME);
</script>

<style lang="scss">
@use '@/assets/scss/reset.scss';
@use '@/assets/scss/fonts.scss';
@use '@/assets/scss/variables.scss';
@use '@/assets/scss/themes.scss';
@use '@/assets/scss/styles.scss';
@use '@/assets/scss/sortable.scss';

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

// Page transition (as in the legacy app): the old page fades out to the right, then the new one fades in from it.
.page-transition-enter-active,
.page-transition-leave-active {
    transition: all 0.2s ease;
}

.page-transition-enter-from,
.page-transition-leave-to {
    opacity: 0;
    transform: translateX(2rem);
}

// Out of the flow while leaving, still filling the layout (legacy pages were always absolute and full-size)
.page-transition-leave-active {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
}

@media (prefers-reduced-motion: reduce) {
    .page-transition-enter-active,
    .page-transition-leave-active {
        transition: none;
    }
}
</style>
