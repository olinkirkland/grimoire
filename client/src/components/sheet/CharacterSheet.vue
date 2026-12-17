<template>
    <article class="character-sheet">
        <SheetRegion
            v-for="region in SHEET_REGIONS"
            :key="region"
            :region="region"
            :items="world.sheet.regions[region] ?? []"
            :world="world"
            :fields="character.fields"
        />
    </article>
</template>

<script setup lang="ts">
import type { Character } from '@/schema/character';
import { SHEET_REGIONS, type World } from '@/schema/world';
import SheetRegion from './SheetRegion.vue';

/** The one printable sheet: a fixed frame of regions, filled from `world.sheet.regions`. */
defineProps<{ world: World; character: Character }>();
</script>

<style lang="scss">
.character-sheet {
    display: grid;
    grid-template-columns: 1fr 1.4fr;
    grid-template-areas:
        'identity path'
        'stats path'
        'conditions path'
        'background path'
        'experience notes';
    grid-auto-rows: min-content;
    gap: 8px;
    box-sizing: border-box;
    width: 210mm;
    min-height: 297mm;
    margin: 0 auto;
    padding: 10mm;
    background: #fff;
    color: #111;

    .sheet-region--identity {
        grid-area: identity;
    }
    .sheet-region--stats {
        grid-area: stats;
    }
    .sheet-region--conditions {
        grid-area: conditions;
    }
    .sheet-region--background {
        grid-area: background;
    }
    .sheet-region--path {
        grid-area: path;
    }
    .sheet-region--experience {
        grid-area: experience;
        min-height: 40mm;
    }
    .sheet-region--notes {
        grid-area: notes;
        min-height: 40mm;
    }
}

@media print {
    @page {
        margin: 0;
    }

    // Only the sheet prints: hide the app shell and any overlay around it
    body * {
        visibility: hidden;
    }
    .character-sheet,
    .character-sheet * {
        visibility: visible;
    }
    .character-sheet {
        position: absolute;
        top: 0;
        left: 0;
        margin: 0;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
    }
}
</style>
