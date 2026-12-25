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
            <span class="sheet-canvas__title secondary">{{
                t('Designer.Sheet.page', { n: designer.pageIndex + 1 })
            }}</span>
            <small v-if="editing" class="muted ml-auto" data-sheet-snap-hint>{{ t('Designer.Sheet.snap-hint') }}</small>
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
            <div
                v-else
                ref="surface"
                class="sheet-canvas__page relative m-auto"
                :class="{ 'sheet-canvas__page--editing': editing, 'sheet-canvas__page--dragging': !!drag.live.value }"
                @pointerdown="onPress"
                @keydown="onKey"
                @click.capture="onClickCapture"
                @dragstart.prevent
            >
                <SheetPaper
                    :page="shownPage ?? page.page"
                    :context="context"
                    :available="zoom === 'fit' ? available : null"
                    :selectable="designer.mode === 'edit'"
                    :selected="selected"
                    :box-label="boxLabel"
                    @select="onSelect"
                >
                    <SheetDots v-if="editing" :orientation="page.page.orientation" />
                </SheetPaper>
                <SheetBoxHandles
                    v-if="editing && handlesRect"
                    :rect="handlesRect"
                    :width="surfaceSize.width.value"
                    :height="surfaceSize.height.value"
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
import SheetBoxHandles from '@/components/designer/SheetBoxHandles.vue';
import SheetDots from '@/components/designer/SheetDots.vue';
import { useElementSize } from '@/composables/use-element-size';
import { useSheetBoxDrag } from '@/composables/use-sheet-box-drag';
import { SHEET_GRID, toCells, type SheetBox } from '@/schema/sheet';
import type { DragHandle } from '@/utils/sheet/sheet-box-drag';
import type { Cells } from '@/utils/sheet/sheet-box-edit';
import { useDesignerStore } from '@/store/designer-store';
import { boxName } from '@/utils/sheet/sheet-box-name';
import { drawnPage, sheetBoxEntries } from '@/utils/sheet/sheet-draft';
import { DEFAULT_PAPER, PAPERS, pageSize } from '@/utils/sheet/sheet-paper';
import { DEFAULT_THEME, documentTheme } from '@/utils/ui/theme';
import { computed, nextTick, ref } from 'vue';
import { useI18n } from 'vue-i18n';

// The canvas of the Sheet tab: the page shown, on the real sheet paper, shrunk to fit the canvas (never past true
// size) or at true size, where the canvas scrolls both ways. Edit mode shows the sheet blank and its boxes can be
// picked; Test mode fills it with the Test answers and picks nothing. Edit mode also draws
// the dots that drags snap to. The page is drawn from the stored draft: boxes with problems are left out (the sheet
// leaves them out too), and each drawn box is mapped back to its stored place.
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

const surface = ref<HTMLElement | null>(null);
const surfaceSize = useElementSize(surface);
const editing = computed(() => designer.mode === 'edit');

const cellsOf = (box: SheetBox): Cells => ({
    x: toCells(box.x),
    y: toCells(box.y),
    w: toCells(box.w),
    h: toCells(box.h)
});
/** The picked box's rectangle as stored. */
const selectedCells = computed(() => {
    const box = selected.value === null ? undefined : page.value?.page.boxes[selected.value];
    return box ? cellsOf(box) : null;
});

// Dragging and resizing: the box is shown at the dragged rectangle, and the draft is written once, on release.
const drag = useSheetBoxDrag({
    surface,
    rect: () => (editing.value ? selectedCells.value : null),
    enabled: () => editing.value,
    focusBox: focusSelected,
    commit: (rect) => {
        const raw = selected.value === null ? undefined : page.value?.indexes[selected.value];
        if (raw !== undefined) designer.setSheetBoxRect(designer.pageIndex, raw, rect);
    },
    watched: () => [designer.draft, designer.pageIndex, designer.mode, designer.selection]
});
const handlesRect = computed(() => drag.live.value ?? selectedCells.value);

/** The page with the dragged box where it is dragged to. */
const shownPage = computed(() => {
    const current = page.value;
    const live = drag.live.value;
    if (!current || !live || selected.value === null) return current?.page ?? null;
    const place = { x: live.x / SHEET_GRID, y: live.y / SHEET_GRID, w: live.w / SHEET_GRID, h: live.h / SHEET_GRID };
    return {
        ...current.page,
        boxes: current.page.boxes.map((box, i) => (i === selected.value ? { ...box, ...place } : box))
    };
});

async function onPress(event: PointerEvent) {
    if (!editing.value || !(event.target instanceof Element)) return;
    const handle = event.target.closest<HTMLElement>('[data-sheet-handle]')?.dataset.sheetHandle;
    if (handle) drag.start(event, handle as DragHandle);
    else if (overSelected(event)) drag.start(event, 'move');
    else if (event.pointerType === 'mouse' && event.button === 0) {
        // A mouse drags any box: the press picks it first. Touch doesn't, since there it may be a scroll.
        const pressed = event.target.closest('[data-sheet-box]');
        const at = [...(surface.value?.querySelectorAll('[data-sheet-box]') ?? [])].findIndex((el) => el === pressed);
        if (at === -1) return;
        onSelect(at);
        // The drag stops when the selection changes, so it starts once this change is through.
        await nextTick();
        drag.start(event, 'move');
    }
}

/** Whether a press is inside the picked box's rectangle on screen, whatever box is drawn on top there. */
function overSelected(event: PointerEvent): boolean {
    const cells = selectedCells.value;
    const page = surface.value?.getBoundingClientRect();
    if (!cells || !page?.width || !page.height) return false;
    const x = ((event.clientX - page.left) / page.width) * SHEET_GRID;
    const y = ((event.clientY - page.top) / page.height) * SHEET_GRID;
    return x >= cells.x && x <= cells.x + cells.w && y >= cells.y && y <= cells.y + cells.h;
}

function focusSelected() {
    surface.value?.querySelector<HTMLElement>('[data-sheet-box-selected]')?.focus({ preventScroll: true });
}

/** Arrow keys count only on the picked box itself (a text field inside the page keeps them). */
function onKey(event: KeyboardEvent) {
    if (event.target instanceof Element && event.target.hasAttribute('data-sheet-box-selected')) drag.keydown(event);
}

function onClickCapture(event: MouseEvent) {
    if (drag.consumeClick()) event.stopPropagation();
}

function onSelect(drawn: number) {
    const raw = page.value?.indexes[drawn];
    if (raw !== undefined) designer.selectShownBox(raw);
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
.sheet-canvas__page--editing {
    user-select: none;
    -webkit-user-select: none;
}

.sheet-canvas__page--dragging {
    cursor: grabbing;
}

.sheet-canvas {
    min-width: 0;
}

.sheet-canvas__bar {
    background-color: var(--background);
    border-bottom: 1px solid var(--surface-border);
}

.sheet-canvas__title {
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
