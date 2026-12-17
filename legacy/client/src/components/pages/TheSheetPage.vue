<template>
    <div v-if="adventurer" class="page sheet-page overflow-auto">
        <CharacterSheet class="sheet-page__sheet shrink-0" :adventurer="adventurer" />
    </div>
</template>

<script setup lang="ts">
import CharacterSheet from '@/components/sheet/CharacterSheet.vue';
import { PageName, router } from '@/router';
import { useAdventurersStore } from '@/store/adventurers-store';
import { trackEvent } from '@/tracker';
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const store = useAdventurersStore();

const adventurer = computed(() => {
    const id = route.params.id;
    return typeof id === 'string' ? store.getAdventurer(id) : undefined;
});

// Unknown id: same handling as the adventurer page
if (!adventurer.value) router.replace({ name: PageName.LOST });

function onClickPrint() {
    const current = adventurer.value;
    if (!current) return;
    trackEvent('print-sheet', { name: current.name, path: current.path, talents: current.talents });
    window.print();
}

onMounted(async () => {
    // Opened from the Review step in a new tab: wait for the web fonts, then open the print dialog
    if (!adventurer.value?.path) return;
    await document.fonts?.ready;
    await new Promise((resolve) => setTimeout(resolve, 300));
    onClickPrint();
});
</script>

<style scoped lang="scss">
.sheet-page {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 0.2in;
    padding: 0.3in;
}

.sheet-page__sheet {
    :deep(.character-sheet__page) {
        box-shadow: 0 0.05in 0.3in rgba(0, 0, 0, 0.25);
    }
}
</style>

<style lang="scss">
// Print only the sheet pages: hide the app chrome and the toolbar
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
        height: auto !important;
    }

    .sheet-page > :not(.sheet-page__sheet) {
        display: none !important;
    }

    .sheet-page__sheet .character-sheet__page {
        box-shadow: none !important;
    }
}
</style>
