<template>
    <div
        class="sheet-paper shrink-0 overflow-hidden"
        :style="{ width: `${size.width * scale}in`, height: `${size.height * scale}in` }"
    >
        <article
            class="sheet-paper__page relative overflow-hidden"
            :style="{
                width: `${size.width}in`,
                height: `${size.height}in`,
                transform: scale < 1 ? `scale(${scale})` : undefined
            }"
            :data-sheet-page="page.orientation"
        >
            <SheetBox v-for="(box, index) in page.boxes" :key="index" :box="box" :context="context" />
        </article>
    </div>
</template>

<script setup lang="ts">
import type { SheetPage } from '@/schema/sheet';
import { fitScale, pageSize } from '@/utils/sheet-paper';
import { computed } from 'vue';
import type { SheetContext } from './sheet-context';
import SheetBox from './SheetBox.vue';

// One page of paper at true size, or shrunk as a whole (so nothing in it moves) to fit `available` CSS px.
const props = defineProps<{ page: SheetPage; context: SheetContext; available?: number | null }>();

const size = computed(() => pageSize(props.page.orientation));
const scale = computed(() => fitScale(size.value.width, props.available ?? null));
</script>

<style lang="scss">
// Not scoped: the app's global styles give every element a font size and color (styles.scss), so the page takes
// them back for everything inside it. The views' own scoped classes still win.
.sheet-paper {
    box-shadow: var(--shadow-md);
}

.sheet-paper__page {
    // Black ink on white paper, whatever the theme. Every element's color is `--text`, so setting it here is enough.
    --text: #000000;
    --sheet-ink: #000000;
    --sheet-paper: #ffffff;
    --sheet-fill: #e6e6e6;
    --sheet-rule: #8c8c8c;

    transform-origin: top left;
    background-color: var(--sheet-paper);
    color: var(--sheet-ink);
    color-scheme: light;
    font-size: 8pt;
    line-height: 1.25;
    text-align: left;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;

    * {
        font-size: inherit;
        line-height: inherit;
    }

    // An answer that isn't there yet: a line to write on
    .rich-text .rich-text__variable--empty[data-variable] {
        display: inline-block;
        min-width: 6em;
        border-bottom: 0.75pt solid currentColor;
        color: inherit;
    }
}
</style>
