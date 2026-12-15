<template>
    <div class="character-sheet" :style="{ '--sheet-ink': color }">
        <article class="character-sheet__page">
            <div class="character-sheet__left">
                <IdentityBlock :adventurer="adventurer" />
                <div class="character-sheet__vitals">
                    <StatsBlock :adventurer="adventurer" />
                    <ConditionsBlock :adventurer="adventurer" :color="color" />
                </div>
                <DetailsBlock class="character-sheet__grow" :adventurer="adventurer" :color="color" />
            </div>
            <PathPanel
                ref="panel"
                class="character-sheet__path"
                :adventurer="adventurer"
                :color="color"
                :items="items"
                :to="split"
            />
            <BondsBlock class="character-sheet__bonds" :adventurer="adventurer" />
            <div class="character-sheet__story">
                <ArcsBlock :adventurer="adventurer" />
                <div class="character-sheet__xp">
                    <ExperienceBlock :experience="adventurer.experience" :color="color" />
                    <p class="character-sheet__footer">{{ t('Sheet.footer') }}</p>
                </div>
            </div>
        </article>
        <!-- Whatever the path panel cannot fit on page 1 continues here, under a repeated path bar -->
        <article v-if="split < items.length" class="character-sheet__page character-sheet__page--continued">
            <PathPanel
                class="character-sheet__continued"
                :adventurer="adventurer"
                :color="color"
                :items="items"
                :from="split"
                continued
            />
        </article>
    </div>
</template>

<script setup lang="ts">
import type Adventurer from '@/adventurer';
import { t } from '@/i18n/locale';
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import ArcsBlock from './ArcsBlock.vue';
import BondsBlock from './BondsBlock.vue';
import ConditionsBlock from './ConditionsBlock.vue';
import DetailsBlock from './DetailsBlock.vue';
import ExperienceBlock from './ExperienceBlock.vue';
import IdentityBlock from './IdentityBlock.vue';
import PathPanel from './PathPanel.vue';
import StatsBlock from './StatsBlock.vue';
import { buildPathItems, countFitting } from './path-items';

const props = defineProps<{ adventurer: Adventurer }>();

// Player marks and handwriting use the adventurer's sheet color; printed parts stay black
const color = computed(() => props.adventurer.options.color || '#000000');

const items = computed(() => buildPathItems(props.adventurer));
/** Index of the first path panel item that moves to page 2; past the end when everything fits on page 1. */
const split = ref(Infinity);
const panel = ref<InstanceType<typeof PathPanel> | null>(null);

/**
 * Lay the whole path panel out on page 1, then cut it after the last item that fits. Page 1 has a fixed size, so its
 * panel body's height is what is available. Without layout (heights all 0) everything stays on page 1.
 */
async function paginate() {
    split.value = Infinity;
    await nextTick();
    const body = panel.value?.body;
    if (!body) return;
    const available = body.getBoundingClientRect().height;
    if (available <= 0) return;
    const heights = Array.from(body.querySelectorAll<HTMLElement>(':scope > [data-sheet-item]')).map(
        (el) => el.getBoundingClientRect().height
    );
    const fitting = countFitting(heights, available, items.value);
    split.value = fitting < items.value.length ? fitting : Infinity;
}

watch(() => props.adventurer, paginate, { deep: true });
onMounted(() => {
    paginate();
    // Web fonts change line wrapping: measure again once they are in
    document.fonts?.ready.then(paginate);
});
</script>

<style scoped lang="scss">
.character-sheet {
    display: flex;
    flex-direction: column;
    gap: 0.3in;
    --sheet-black: #111111;
    --sheet-panel: #e8e6e3;
    --sheet-subhead: #b3b3b3;
    --sheet-text: #111111;
    // Alegreya SC for the path title, stat names and footer; bold Arvo caps for every section bar, like the official sheet
    --sheet-heading: 'Alegreya SC', serif;
    --sheet-bar: var(--body);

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

// One landscape letter page. Fixed height: the path panel's overflow goes to page 2 instead of stretching it.
.character-sheet__page {
    box-sizing: border-box;
    width: 11in;
    height: 8.5in;
    padding: 0.3in 0.24in 0.24in;
    display: grid;
    // The path panel takes 59% of the width: the narrowest that fits every path's talents on page 1 at 8.25pt
    grid-template-columns: minmax(0, 41fr) minmax(0, 59fr);
    grid-template-rows: minmax(0, 1fr) auto;
    gap: 0.18in 0.2in;
    background: white;
}

// The continuation spans the page; its height grows rather than clipping if even page 2 is not enough
.character-sheet__page--continued {
    display: flex;
    flex-direction: column;
    height: auto;
    min-height: 8.5in;
}

.character-sheet__continued {
    flex: 1;
}

.character-sheet__path {
    min-height: 0;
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
    font-family: var(--sheet-heading);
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

    // Each page prints on its own sheet of paper
    .character-sheet {
        display: block;
    }

    .character-sheet__page {
        box-shadow: none;
        break-after: page;
    }

    .character-sheet__page:last-child {
        break-after: auto;
    }
}
</style>
