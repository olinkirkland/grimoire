<template>
    <main class="home w-full h-full p-4 flex flex-col items-center justify-center gap-4">
        <h1 class="logo">{{ t('Brand.name') }}</h1>
        <p class="muted">{{ t('Brand.tagline') }}</p>
    </main>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<style scoped lang="scss">
h1 {
    font-size: 6.4rem;
    color: var(--primary-alt);
}
</style>
