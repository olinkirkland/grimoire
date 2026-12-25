<template>
    <div
        class="sheet-paper shrink-0 overflow-hidden"
        :style="{
            width: `${size.width * scale}in`,
            height: `${size.height * scale}in`,
            '--sheet-w': `${size.width}in`,
            '--sheet-h': `${size.height}in`
        }"
        :data-sheet-paper="paper"
        :data-sheet-orientation="page.orientation"
    >
        <article
            class="sheet-paper__page relative overflow-hidden"
            :style="{
                width: `${size.width}in`,
                height: `${size.height}in`,
                '--sheet-scale': selectable ? scale : undefined,
                transform: scale < 1 ? `scale(${scale})` : undefined
            }"
            :data-sheet-page="page.orientation"
        >
            <!-- Drawn on the paper, behind the boxes (the Designer's dots) -->
            <slot></slot>
            <SheetBox
                v-for="(box, index) in page.boxes"
                :key="index"
                :box="box"
                :context="context"
                :page-height="size.height * PX_PER_INCH"
                :fixed="continuation"
                :selectable="selectable"
                :selected="selectable && selected === index"
                :label="boxLabel?.(index)"
                @fit="emit('fit', index, $event)"
                @select="emit('select', index)"
            />
        </article>
    </div>
</template>

<script setup lang="ts">
import type { SheetPage } from '@/schema/sheet';
import type { BoxFit } from '@/composables/use-sheet-fit';
import type { Slice } from '@/utils/sheet/sheet-fit';
import { DEFAULT_PAPER, fitScale, pageSize, PAPERS, PX_PER_INCH, type PaperId } from '@/utils/sheet/sheet-paper';
import { computed } from 'vue';
import type { SheetContext } from './sheet-context';
import SheetBox from './SheetBox.vue';

// One page of paper at true size, or shrunk as a whole (so nothing in it moves) to fit `available` CSS px.
// An extra page (`continuation`) holds one box, showing only its part of the content. The Designer makes the boxes
// `selectable`; printing and the sheet page never do.
const props = withDefaults(
    defineProps<{
        page: SheetPage;
        context: SheetContext;
        available?: number | null;
        paper?: PaperId;
        continuation?: { pt: number | null; slice: Slice };
        /** The Designer's editing: boxes can be picked, and a click on the empty page picks none (`select` with null). */
        selectable?: boolean;
        /** The picked box (its place among the page's boxes). */
        selected?: number | null;
        boxLabel?: (box: number) => string;
    }>(),
    {
        available: null,
        paper: DEFAULT_PAPER,
        continuation: undefined,
        selectable: false,
        selected: null,
        boxLabel: undefined
    }
);
const emit = defineEmits<{ fit: [box: number, fit: BoxFit]; select: [box: number] }>();

const size = computed(() => pageSize(props.page.orientation, PAPERS[props.paper]));
const scale = computed(() => fitScale(size.value.width, props.available ?? null));
</script>

<style lang="scss">
// Not scoped: the app's global styles give every element a font size and color (styles.scss), so the page takes
// them back for everything inside it. The views' own scoped classes still win.
.sheet-paper {
    box-shadow: var(--shadow-md);
}

// On paper: each page is exactly one physical page (named by `printPageCss`, margin 0), at true size, without the
// preview's shadow. One pixel shorter, so rounding never pushes a blank page after it.
@media print {
    .sheet-paper {
        width: var(--sheet-w) !important;
        height: calc(var(--sheet-h) - 1px) !important;
        box-shadow: none;
        break-inside: avoid;
    }

    .sheet-paper + .sheet-paper {
        break-before: page;
    }

    .sheet-paper__page {
        transform: none !important;
    }
}

.sheet-paper__page {
    // Black ink on white paper, whatever the theme. Text inherits its color, so setting it here is enough.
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
