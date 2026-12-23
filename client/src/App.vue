<template>
    <div class="app-layout relative overflow-hidden flex flex-col">
        <div class="pattern absolute inset-0 pointer-events-none" aria-hidden="true"></div>
        <!-- Saved data is read from IndexedDB first, so no page shows an empty library before it arrives. -->
        <template v-if="loaded">
            <router-view v-slot="{ Component }">
                <Transition name="page-transition" mode="out-in">
                    <component :is="Component" />
                </Transition>
            </router-view>
            <JsonInspector />
        </template>
        <p v-else class="app-loading muted grow flex items-center justify-center" role="status">
            <span v-if="slow">{{ t('App.loading') }}</span>
        </p>
        <Tooltip :id="TOOLTIP_ID" :text="tooltipState.text" :anchor="tooltipState.anchor" />
    </div>
</template>

<script setup lang="ts">
import JsonInspector from '@/components/JsonInspector.vue';
import Tooltip from '@/components/ui/Tooltip.vue';
import { TOOLTIP_ID, tooltipState } from '@/controllers/tooltip';
import { isStorageLoaded, loadStorage, onStorageDeleted } from '@/utils/storage/storage-util';
import { applyTheme, DEFAULT_THEME } from '@/utils/ui/theme';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

// Stores read saved data from memory, so they are made only once it is loaded (pages and the inspector wait).
const loaded = ref(isStorageLoaded());
// Another tab deleted all saved data: start again empty, so nothing shown here is saved back.
onStorageDeleted(() => location.reload());
void loadStorage().then(() => (loaded.value = true));
// Most loads take a few milliseconds: the text only appears if one takes long enough to notice.
const slow = ref(false);
setTimeout(() => (slow.value = true), 300);

// The app shows Grimwild Light; a world's theme is set only on that world's own pages (utils/ui/theme.ts).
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

// Shown for the moment saved data takes to load
.app-loading {
    color: var(--text);
    font-family: var(--body);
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
