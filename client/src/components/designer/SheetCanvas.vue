<template>
    <section
        class="sheet-canvas world-page flex flex-col gap-0 overflow-hidden"
        :data-theme="theme"
        :data-canvas-mode="designer.mode"
        :data-sheet-zoom="zoom"
        data-designer-canvas
        data-sheet-canvas
    >
        <div v-if="page" class="sheet-canvas__bar flex items-center justify-between gap-3 px-6 py-3" data-sheet-toolbar>
            <span class="sheet-canvas__title">{{ t('Designer.Sheet.page', { n: designer.pageIndex + 1 }) }}</span>
            <ButtonBar data-sheet-zoom-bar>
                <Button
                    v-for="option in ZOOMS"
                    :key="option"
                    :pressed="zoom === option"
                    :aria-pressed="zoom === option"
                    :data-zoom="option"
                    @click="zoom = option"
                >
                    <span>{{ t(`Designer.Sheet.Zoom.${option}`) }}</span>
                </Button>
            </ButtonBar>
        </div>
        <div ref="scroller" class="sheet-canvas__stage flex grow min-h-0 overflow-auto p-6">
            <p v-if="!page || !context" class="sheet-canvas__empty" data-sheet-none>
                {{ t('Designer.Sheet.none-shown') }}
            </p>
            <div v-else class="m-auto">
                <SheetPaper
                    :page="page.page"
                    :context="context"
                    :available="zoom === 'fit' ? available : null"
                    :selectable="designer.mode === 'edit'"
                    :selected="selected"
                    :box-label="boxLabel"
                    @select="onSelect"
                />
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import { sheetContext } from '@/components/sheet/sheet-context';
import SheetPaper from '@/components/sheet/SheetPaper.vue';
import Button from '@/components/ui/Button.vue';
import ButtonBar from '@/components/ui/ButtonBar.vue';
import { useElementSize } from '@/composables/use-element-size';
import { useDesignerStore } from '@/store/designer-store';
import { boxName } from '@/utils/sheet-box-name';
import { drawnPage, sheetBoxEntries } from '@/utils/sheet-draft';
import { DEFAULT_PAPER, PAPERS, pageSize } from '@/utils/sheet-paper';
import { DEFAULT_THEME, documentTheme } from '@/utils/theme';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// The canvas of the Sheet tab: the page shown, on the real sheet paper, shrunk to fit the canvas (never past true
// size) or at true size, where the canvas scrolls both ways. Edit mode shows the sheet blank and its boxes can be
// picked; Test mode fills it with the Test answers and picks nothing. The page is drawn from the stored draft: boxes
// with problems are left out (the sheet leaves them out too), and each drawn box is mapped back to its stored place.
const { t } = useI18n();
const designer = useDesignerStore();

const ZOOMS = ['fit', 'actual'] as const;
const zoom = ref<(typeof ZOOMS)[number]>('fit');
/** The canvas's padding on one side, in px (`p-6` is 1.5rem, which is 15px at the 10px root). */
const GUTTER = 15;

const scroller = ref<HTMLElement | null>(null);
const size = useElementSize(scroller);

const theme = computed(() => (designer.draft ? documentTheme(designer.draft) : DEFAULT_THEME));
const errors = computed(() => designer.loaded?.errors ?? []);
const page = computed(() => {
    if (!designer.draft || designer.pageIndex < 0) return null;
    const drawn = drawnPage(designer.draft, designer.pageIndex, errors.value);
    return { page: { orientation: drawn.orientation, boxes: drawn.boxes }, indexes: drawn.indexes };
});
/** Blank in Edit mode; with the answers given in Test mode in Test mode. */
const context = computed(() =>
    designer.loaded
        ? sheetContext(designer.loaded.world, designer.mode === 'test' ? designer.testFields : undefined)
        : null
);

/** The width the page may take, in CSS px: it fits the canvas both across and down. */
const available = computed(() => {
    if (!page.value || !size.width.value) return null;
    const paper = pageSize(page.value.page.orientation, PAPERS[DEFAULT_PAPER]);
    const across = size.width.value - 2 * GUTTER;
    if (!size.height.value) return across;
    const down = size.height.value - 2 * GUTTER;
    return Math.min(across, (down * paper.width) / paper.height);
});

/** The picked box's place among the drawn ones (null when it isn't drawn, or on another page). */
const selected = computed(() => {
    const selection = designer.selection;
    if (selection?.kind !== 'box' || selection.page !== designer.pageIndex) return null;
    const at = page.value?.indexes.indexOf(selection.box) ?? -1;
    return at === -1 ? null : at;
});

function onSelect(drawn: number | null) {
    const raw = drawn === null ? undefined : page.value?.indexes[drawn];
    designer.selectShownBox(raw ?? null);
}

function boxLabel(drawn: number): string {
    const raw = page.value?.indexes[drawn];
    const entry = designer.draft
        ? sheetBoxEntries(designer.draft, designer.pageIndex, errors.value).find((item) => item.index === raw)
        : undefined;
    return entry ? boxName(entry, t) : '';
}
</script>

<style scoped lang="scss">
.sheet-canvas {
    min-width: 0;
}

.sheet-canvas__bar {
    background-color: var(--background);
    border-bottom: 1px solid var(--surface-border);
}

.sheet-canvas__title {
    font-size: 1.4rem;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--surface-dark);
}

.sheet-canvas__stage {
    min-height: 0;
}

.sheet-canvas__empty {
    font-style: italic;
    color: var(--surface-dark);
}
</style>
