<template>
    <article class="character-sheet" :style="{ '--sheet-ink': color }">
        <div class="character-sheet__left">
            <IdentityBlock :adventurer="adventurer" />
            <div class="character-sheet__vitals">
                <StatsBlock :adventurer="adventurer" />
                <ConditionsBlock :adventurer="adventurer" :color="color" />
            </div>
            <DetailsBlock class="character-sheet__grow" :adventurer="adventurer" :color="color" />
        </div>
        <PathPanel class="character-sheet__path" :adventurer="adventurer" :color="color" />
        <BondsBlock class="character-sheet__bonds" :adventurer="adventurer" />
        <div class="character-sheet__story">
            <ArcsBlock :adventurer="adventurer" />
            <div class="character-sheet__xp">
                <ExperienceBlock :experience="adventurer.experience" :color="color" />
                <p class="character-sheet__footer">{{ t('Sheet.footer') }}</p>
            </div>
        </div>
    </article>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { computed } from 'vue';
import ArcsBlock from './ArcsBlock.vue';
import BondsBlock from './BondsBlock.vue';
import ConditionsBlock from './ConditionsBlock.vue';
import DetailsBlock from './DetailsBlock.vue';
import ExperienceBlock from './ExperienceBlock.vue';
import IdentityBlock from './IdentityBlock.vue';
import PathPanel from './PathPanel.vue';
import StatsBlock from './StatsBlock.vue';

const props = defineProps<{ adventurer: Adventurer }>();

// Player marks and handwriting use the adventurer's sheet color; printed parts stay black
const color = computed(() => props.adventurer.options.color || '#000000');
</script>

<style scoped lang="scss">
.character-sheet {
    --sheet-black: #111111;
    --sheet-panel: #e8e6e3;
    --sheet-subhead: #b3b3b3;
    --sheet-text: #111111;
    // Oleo for the path title and stat names; bold Arvo caps for every section bar, like the official sheet
    --sheet-heading: var(--display);
    --sheet-bar: var(--body);

    box-sizing: border-box;
    width: 11in;
    min-height: 8.5in;
    padding: 0.3in 0.24in 0.24in;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: 1fr auto;
    gap: 0.18in 0.2in;
    background: white;
    color: var(--sheet-text);
    font-family: var(--body);
    font-size: 7.5pt;
    line-height: 1.2;
    text-align: left;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;

    :deep(*) {
        box-sizing: border-box;
    }
}

.character-sheet__left {
    display: flex;
    flex-direction: column;
    gap: 0.14in;
}

.character-sheet__vitals {
    display: grid;
    grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
    gap: 0.12in;
}

.character-sheet__grow {
    flex: 1;
}

.character-sheet__story {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.14in;
}

.character-sheet__xp {
    display: flex;
    flex-direction: column;
    gap: 0.06in;
}

.character-sheet__footer {
    font-family: var(--display);
    font-size: 1.1em;
    text-align: right;
    color: #555555;
}
</style>

<style lang="scss">
// The app's global styles size and color every element (`* { font-size: 1.6rem }`, h1–h6, p, section).
// Inside the sheet, text inherits from the page so each block sizes in em; block classes still win (higher specificity).
.character-sheet * {
    font-size: inherit;
    color: inherit;
    line-height: inherit;
}

.character-sheet :is(h1, h2, h3, h4, h5, h6) {
    font-weight: inherit;
    text-transform: none;
}

.character-sheet section {
    width: auto;
    gap: 0;
}

@media print {
    @page {
        size: letter landscape;
        margin: 0;
    }

    // A sheet taller than one page flows onto a second one rather than being clipped
    .character-sheet {
        width: 11in;
        min-height: 8.5in;
        box-shadow: none;
    }
}
</style>
