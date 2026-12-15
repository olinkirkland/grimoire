<template>
    <div class="page sheet-page">
        <p v-if="!adventurer" class="sheet-page__missing">{{ t('Sheet.not-found') }}</p>
        <template v-else>
            <CharacterSheet class="sheet-page__sheet" :adventurer="adventurer" />
        </template>
    </div>
</template>

<script setup lang="ts">
import { t } from '@/i18n/locale';
import { useAdventurersStore } from '@/store/adventurers-store';
import { loadAdventurer } from '@/schema';
import type Adventurer from '@/adventurer';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import CharacterSheet from './CharacterSheet.vue';

// Dev-only page (#10): the dynamic sheet on its own, for design review.
// `/dev/sheet/fixture-wizard` previews a test fixture.
const route = useRoute();
const store = useAdventurersStore();

const fixtures = import.meta.glob<{ default: unknown }>('../../../test/fixtures/sheet/*.json');
const fixtureAdventurer = ref<Adventurer>();

watch(
    () => route.params.id,
    async (id) => {
        fixtureAdventurer.value = undefined;
        if (typeof id !== 'string' || !id.startsWith('fixture-')) return;
        const load = fixtures[`../../../test/fixtures/sheet/${id.slice('fixture-'.length)}.json`];
        const result = load ? loadAdventurer((await load()).default) : undefined;
        if (result?.ok) fixtureAdventurer.value = result.adventurer;
    },
    { immediate: true }
);

const adventurer = computed(() => {
    const id = route.params.id;
    if (typeof id !== 'string') return undefined;
    return id.startsWith('fixture-') ? fixtureAdventurer.value : store.getAdventurer(id);
});
</script>

<style scoped lang="scss">
.sheet-page {
    overflow: auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 0.3in;
    padding: 0.3in;
}

.sheet-page__sheet {
    flex-shrink: 0;

    :deep(.character-sheet__page) {
        box-shadow: 0 0.05in 0.3in rgba(0, 0, 0, 0.25);
    }
}

.sheet-page__missing {
    font-weight: bold;
}
</style>

<style lang="scss">
// Print only the dynamic sheet: hide the app chrome
@media print {
    html,
    body {
        margin: 0;
        background: white;
    }

    .app-layout {
        height: auto !important;
        min-height: 0 !important;
        overflow: visible !important;
        display: block !important;
        background: white !important;
    }

    .app-layout > :not(.sheet-page) {
        display: none !important;
    }

    .sheet-page {
        position: static !important;
        overflow: visible !important;
        padding: 0 !important;
        display: block !important;
    }

    .sheet-page__sheet .character-sheet__page {
        box-shadow: none !important;
    }
}
</style>
