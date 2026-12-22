<template>
    <header class="home-header w-full" data-home-header>
        <div class="home-header__inner w-full mx-auto px-8 py-5 flex items-center justify-between gap-6 max-md:px-6">
            <div class="flex flex-col gap-1">
                <h1 class="logo home-header__logo">{{ t('Brand.name') }}</h1>
                <p class="home-header__tagline">{{ t('Brand.tagline') }}</p>
            </div>
            <div class="flex flex-wrap justify-end gap-3">
                <Button data-action="manage-worlds" @click="emit('manage-worlds')">
                    <span>{{ t('Home.manage-worlds') }}</span>
                </Button>
                <Button
                    square
                    data-action="open-settings"
                    :aria-label="t('AppSettings.open')"
                    v-tooltip="t('AppSettings.open')"
                    @click="emit('settings')"
                >
                    <i class="fas fa-cog" aria-hidden="true"></i>
                </Button>
            </div>
        </div>
    </header>
</template>

<script setup lang="ts">
// Home's top band: the logo and tagline on the left, the world library and app Settings on the right.
import { vTooltip } from '@/directives/tooltip';
import Button from '@/components/ui/Button.vue';
import { useI18n } from 'vue-i18n';

const emit = defineEmits<{ 'manage-worlds': []; settings: [] }>();
const { t } = useI18n();
</script>

<style scoped lang="scss">
.home-header {
    background-color: var(--background);
    border-bottom: 1px solid var(--surface-border);
    box-shadow: var(--shadow-sm);
}

.home-header__inner {
    max-width: 120rem;
}

.home-header__logo {
    font-size: 4rem;
}

.home-header__tagline {
    font-size: 1.4rem;
    color: var(--surface-dark);
}

@media (max-width: 767.98px) {
    .home-header__logo {
        font-size: 3rem;
    }
}
</style>
