<template>
    <div class="page sheet-page">
        <!-- `/dev/sheet/bubbles`: every Bubble shape and state, at sheet size and enlarged (#31) -->
        <table v-if="route.params.id === 'bubbles'" class="sheet-page__bubbles">
            <tr v-for="shape in BUBBLE_SHAPES" :key="shape">
                <th>{{ shape }}</th>
                <td v-for="state in BUBBLE_STATES" :key="state">
                    <Bubble :shape="shape" :state="state" :size="13" />
                    <Bubble :shape="shape" :state="state" :size="40" />
                    <span>{{ state }}</span>
                </td>
            </tr>
        </table>
        <p v-else-if="!adventurer" class="sheet-page__missing">{{ t('Sheet.not-found') }}</p>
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
import Bubble, { type BubbleShape, type BubbleState } from './Bubble.vue';
import CharacterSheet from './CharacterSheet.vue';

// Dev-only page (#10): the dynamic sheet on its own, for design review.
// `/dev/sheet/fixture-wizard` previews a test fixture.
const route = useRoute();
const store = useAdventurersStore();

const BUBBLE_SHAPES: BubbleShape[] = ['round', 'square', 'diamond'];
const BUBBLE_STATES: BubbleState[] = ['empty', 'filled', 'marked'];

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

.sheet-page__bubbles {
    background: white;
    font-family: sans-serif;
    font-size: 14px;

    th,
    td {
        padding: 0.15in 0.25in;
        text-align: left;
    }

    td {
        display: flex;
        align-items: center;
        gap: 0.15in;
    }

    tr {
        display: flex;
        align-items: center;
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
