<template>
    <div class="page sheet-page">
        <p v-if="!adventurer" class="sheet-page__missing">{{ t('Sheet.not-found') }}</p>
        <template v-else>
            <CharacterSheet class="sheet-page__sheet" :adventurer="adventurer" />
            <div class="sheet-page__compare">
                <p class="sheet-page__caption">{{ t('Sheet.Dev.png-export') }}</p>
                <img v-if="pngUrl" class="sheet-page__png" :src="pngUrl" alt="" />
                <p v-else-if="pngError" class="sheet-page__caption">{{ pngError }}</p>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { t } from '@/i18n/locale';
import { paintSheet } from '@/sheet-painter';
import { useAdventurersStore } from '@/store/adventurers-store';
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import CharacterSheet from './CharacterSheet.vue';

// Dev-only page (#10): the dynamic sheet next to the PNG export, for side-by-side review
const route = useRoute();
const store = useAdventurersStore();

const adventurer = computed(() => {
    const id = route.params.id;
    return typeof id === 'string' ? store.getAdventurer(id) : undefined;
});

const pngUrl = ref('');
const pngError = ref('');

watch(
    adventurer,
    async (value) => {
        pngUrl.value = '';
        pngError.value = '';
        if (!value?.path) return;
        try {
            const canvas = await paintSheet(value);
            pngUrl.value = canvas.toDataURL('image/png');
        } catch (e) {
            pngError.value = e instanceof Error ? e.message : String(e);
        }
    },
    { immediate: true }
);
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

.sheet-page__compare {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.1in;
}

.sheet-page__png {
    width: 11in;
    background: white;
    box-shadow: 0 0.05in 0.3in rgba(0, 0, 0, 0.25);
}

.sheet-page__caption,
.sheet-page__missing {
    font-weight: bold;
}
</style>

<style lang="scss">
// Print only the dynamic sheet: hide the app chrome and the PNG comparison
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

    .sheet-page__compare {
        display: none !important;
    }
}
</style>
