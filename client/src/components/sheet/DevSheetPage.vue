<template>
    <div class="page sheet-page">
        <label class="sheet-page__fonts">
            Heading font
            <select :value="fontKey" @change="selectFont(($event.target as HTMLSelectElement).value)">
                <option v-for="(font, key) in HEADING_FONTS" :key="key" :value="key">{{ font.label }}</option>
            </select>
        </label>
        <p v-if="!adventurer" class="sheet-page__missing">{{ t('Sheet.not-found') }}</p>
        <template v-else>
            <CharacterSheet
                class="sheet-page__sheet"
                :style="{ '--sheet-heading': HEADING_FONTS[fontKey].css }"
                :adventurer="adventurer"
            />
        </template>
    </div>
</template>

<script setup lang="ts">
import { t } from '@/i18n/locale';
import { useAdventurersStore } from '@/store/adventurers-store';
import { loadAdventurer } from '@/schema';
import type Adventurer from '@/adventurer';
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import CharacterSheet from './CharacterSheet.vue';

// Dev-only page (#10): the dynamic sheet on its own, for design review.
// `/dev/sheet/fixture-wizard` previews a test fixture; `?font=cinzel` swaps the heading font (#29).
const route = useRoute();
const router = useRouter();
const store = useAdventurersStore();

const HEADING_FONTS: Record<string, { label: string; css: string; family?: string }> = {
    oleo: { label: 'Oleo Script Swash Caps (current)', css: 'var(--display)' },
    cinzel: { label: 'Cinzel', css: "'Cinzel', serif", family: 'Cinzel:wght@400;700' },
    alegreya: { label: 'Alegreya SC', css: "'Alegreya SC', serif", family: 'Alegreya+SC:wght@400;700' },
    'im-fell': { label: 'IM Fell English SC', css: "'IM Fell English SC', serif", family: 'IM+Fell+English+SC' },
    spectral: { label: 'Spectral SC', css: "'Spectral SC', serif", family: 'Spectral+SC:wght@400;700' }
};

const fixtures = import.meta.glob<{ default: unknown }>('../../../test/fixtures/sheet/*.json');
const fixtureAdventurer = ref<Adventurer>();

const fontKey = computed(() => {
    const key = route.query.font;
    return typeof key === 'string' && key in HEADING_FONTS ? key : 'oleo';
});

function selectFont(key: string) {
    router.replace({ query: { ...route.query, font: key } });
}

// Candidate fonts load only on this page, from a runtime <link>, so the production bundle never carries them
onMounted(() => {
    const families = Object.values(HEADING_FONTS)
        .filter((f) => f.family)
        .map((f) => `family=${f.family}`)
        .join('&');
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    link.dataset.devFonts = 'true';
    document.head.appendChild(link);
});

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

.sheet-page__fonts {
    font-family: sans-serif;
    font-size: 14px;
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

    .sheet-page__fonts {
        display: none !important;
    }

    .sheet-page__sheet .character-sheet__page {
        box-shadow: none !important;
    }
}
</style>
