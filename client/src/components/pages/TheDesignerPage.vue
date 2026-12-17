<template>
    <main class="designer grow flex flex-col items-center justify-center gap-4 p-6" data-designer>
        <h2>{{ t('Designer.coming-soon') }}</h2>
        <p v-if="name" class="muted">{{ name }}</p>
        <router-link :to="{ name: PageName.HOME }" class="designer__back">{{ t('Designer.back-home') }}</router-link>
    </main>
</template>

<script setup lang="ts">
// Placeholder for the World Designer (#63), opened from Manage worlds.
import { PageName } from '@/router';
import { useWorldStore } from '@/store/world-store';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

const { t } = useI18n();
const route = useRoute();
const worldStore = useWorldStore();
const name = computed(() => {
    const id = route.params.worldId;
    return typeof id === 'string' ? (worldStore.worldById(id)?.name ?? '') : '';
});
</script>

<style scoped lang="scss">
.designer__back {
    color: var(--primary-dark);
}
</style>
